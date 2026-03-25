<#
.SYNOPSIS
    Inserts missing ClassificationCodes and Crosswalks for Standards 8-16.

.DESCRIPTION
    The original import stopped at CrosswalkID 32 767 (SMALLINT overflow),
    leaving 3 812 items without Standards 8-16 crosswalks.

    Prerequisite: Fix_Missing_Crosswalks.sql must already have been run
    (or the CrosswalkID column must already be INT).

    This script:
      1. Reads Data\Mapping.csv properly (handles RFC 4180 quoted fields).
      2. Bulk-inserts data into a temp staging table via SqlBulkCopy.
      3. Inserts any missing ClassificationCodes for Standards 8-16.
      4. Generates all missing crosswalk pairs (StdA < StdB) for items
         that currently have zero Standards 8-16 crosswalks.
      5. Prints before/after counts.

.PARAMETER Server
    SQL Server instance. Defaults to (localdb)\MSSQLLocalDB.

.PARAMETER Database
    Database name. Defaults to ClassificationMapping.

.EXAMPLE
    .\Fix_Missing_Crosswalk_Data.ps1
    .\Fix_Missing_Crosswalk_Data.ps1 -Server ".\SQLEXPRESS" -Database "ClassificationMapping"
#>
[CmdletBinding()]
param(
    [string]$Server   = '(localdb)\MSSQLLocalDB',
    [string]$Database = 'ClassificationMapping'
)

$ErrorActionPreference = 'Stop'

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
$scriptDir = Split-Path $MyInvocation.MyCommand.Path -Parent
$csvPath   = Join-Path $scriptDir '..\Data\Mapping.csv'

if (-not (Test-Path $csvPath)) {
    throw "CSV not found at: $csvPath"
}

$connStr = "Server=$Server;Database=$Database;Integrated Security=True;TrustServerCertificate=True;"

# ---------------------------------------------------------------------------
# Helper: run a scalar SQL command and return the single result
# ---------------------------------------------------------------------------
function Invoke-Scalar {
    param([System.Data.SqlClient.SqlConnection]$Conn, [string]$Sql, [int]$Timeout = 300)
    $c = $Conn.CreateCommand()
    $c.CommandText    = $Sql
    $c.CommandTimeout = $Timeout
    return $c.ExecuteScalar()
}

# Helper: run a non-query (DDL / DML)
function Invoke-NonQuery {
    param([System.Data.SqlClient.SqlConnection]$Conn, [string]$Sql, [int]$Timeout = 300)
    $c = $Conn.CreateCommand()
    $c.CommandText    = $Sql
    $c.CommandTimeout = $Timeout
    [void]$c.ExecuteNonQuery()
}

# ---------------------------------------------------------------------------
# STEP 0 : Pre-run diagnostics
# ---------------------------------------------------------------------------
Write-Host ''
Write-Host '=== Fix Missing Crosswalk Data ===' -ForegroundColor Cyan
Write-Host "Server  : $Server"
Write-Host "Database: $Database"
Write-Host "CSV     : $csvPath"
Write-Host ''

$conn = New-Object System.Data.SqlClient.SqlConnection $connStr
$conn.Open()

$preCounts = Invoke-Scalar $conn @"
SELECT
    CAST(MAX(CrosswalkID)  AS NVARCHAR) + ' (type: ' +
    (SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_NAME='Crosswalks' AND COLUMN_NAME='CrosswalkID') + ')' +
    ' | total CW: '      + CAST(COUNT(*)           AS NVARCHAR) +
    ' | itemsWithIDcw: '  + CAST((SELECT COUNT(DISTINCT ItemID) FROM Crosswalks WHERE SourceSystem>=8) AS NVARCHAR) +
    ' | itemsMissing: '   + CAST((SELECT COUNT(*) FROM Items WHERE ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8)) AS NVARCHAR) +
    ' | codesStd8to16: '  + CAST((SELECT COUNT(*) FROM ClassificationCodes WHERE StandardID>=8) AS NVARCHAR)
FROM Crosswalks
"@
Write-Host "PRE : $preCounts"

# Guard: CrosswalkID must already be INT (run the SQL script first if not)
$cwType = Invoke-Scalar $conn "SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Crosswalks' AND COLUMN_NAME='CrosswalkID'"
if ($cwType -ne 'int') {
    throw "CrosswalkID is still '$cwType'. Run Fix_Missing_Crosswalks.sql first to expand it to INT."
}

# ---------------------------------------------------------------------------
# STEP 1 : Read CSV (Import-Csv handles RFC 4180 quoted fields correctly)
# ---------------------------------------------------------------------------
Write-Host ''
Write-Host 'Step 1: Reading CSV...' -ForegroundColor Yellow

# Column headers match the CSV column order (11 columns, semicolon-delimited)
$csvHeaders = @('ItemID','ItemName','Std8','Std9','Std10','Std11','Std12','Std13','Std14','Std15','Std16')
$rows = Import-Csv -Path $csvPath -Delimiter ';' -Header $csvHeaders |
        Select-Object -Skip 1   # skip the actual header row

Write-Host "  Rows read: $($rows.Count)"

# ---------------------------------------------------------------------------
# STEP 2 : Build DataTable and bulk-insert into temp staging table
# ---------------------------------------------------------------------------
Write-Host ''
Write-Host 'Step 2: Loading staging table...' -ForegroundColor Yellow

# Create the staging table on the existing connection
Invoke-NonQuery $conn @"
IF OBJECT_ID('tempdb..#MappingStaging') IS NOT NULL DROP TABLE #MappingStaging;
CREATE TABLE #MappingStaging (
    ItemID      SMALLINT      NOT NULL,
    ItemName    NVARCHAR(500) NOT NULL,
    Std8_Code   NVARCHAR(20)  NULL,   -- StandardID  8 : TFM System: ID
    Std9_Code   NVARCHAR(20)  NULL,   -- StandardID  9 : IFC4.0 Flat: ID
    Std10_Code  NVARCHAR(20)  NULL,   -- StandardID 10 : IEC 81346-2 2019: ID
    Std11_Code  NVARCHAR(20)  NULL,   -- StandardID 11 : NS 3451:2009 utg4: ID
    Std12_Code  NVARCHAR(20)  NULL,   -- StandardID 12 : NS 3420:2019: ID
    Std13_Code  NVARCHAR(20)  NULL,   -- StandardID 13 : TFM 2017: ID
    Std14_Code  NVARCHAR(20)  NULL,   -- StandardID 14 : NS 3450:2014 C1: ID
    Std15_Code  NVARCHAR(20)  NULL,   -- StandardID 15 : NS 3451:2022: ID
    Std16_Code  NVARCHAR(20)  NULL    -- StandardID 16 : IFC4.3H: ID
);
"@

# Build DataTable
$dt = New-Object System.Data.DataTable 'MappingStaging'
[void]$dt.Columns.Add('ItemID',     [int])
[void]$dt.Columns.Add('ItemName',   [string])
[void]$dt.Columns.Add('Std8_Code',  [string])
[void]$dt.Columns.Add('Std9_Code',  [string])
[void]$dt.Columns.Add('Std10_Code', [string])
[void]$dt.Columns.Add('Std11_Code', [string])
[void]$dt.Columns.Add('Std12_Code', [string])
[void]$dt.Columns.Add('Std13_Code', [string])
[void]$dt.Columns.Add('Std14_Code', [string])
[void]$dt.Columns.Add('Std15_Code', [string])
[void]$dt.Columns.Add('Std16_Code', [string])

$normalise = { param($v) if ([string]::IsNullOrWhiteSpace($v)) { [System.DBNull]::Value } else { $v.Trim() } }

foreach ($r in $rows) {
    $dr = $dt.NewRow()
    $dr['ItemID']     = [int]$r.ItemID
    $dr['ItemName']   = $r.ItemName.Trim()
    $dr['Std8_Code']  = & $normalise $r.Std8
    $dr['Std9_Code']  = & $normalise $r.Std9
    $dr['Std10_Code'] = & $normalise $r.Std10
    $dr['Std11_Code'] = & $normalise $r.Std11
    $dr['Std12_Code'] = & $normalise $r.Std12
    $dr['Std13_Code'] = & $normalise $r.Std13
    $dr['Std14_Code'] = & $normalise $r.Std14
    $dr['Std15_Code'] = & $normalise $r.Std15
    # Strip trailing CR that Windows CRLF line endings leave in the last column
    $std16 = if ($r.Std16) { $r.Std16 -replace '\r','' } else { $null }
    $dr['Std16_Code'] = & $normalise $std16
    $dt.Rows.Add($dr)
}

# SqlBulkCopy uses the SAME connection so the local temp table is visible
$bulk = New-Object System.Data.SqlClient.SqlBulkCopy($conn)
$bulk.DestinationTableName = '#MappingStaging'
$bulk.BulkCopyTimeout      = 120
$bulk.WriteToServer($dt)
$bulk.Close()

$stagingCount = Invoke-Scalar $conn 'SELECT COUNT(*) FROM #MappingStaging'
Write-Host "  Staging rows loaded: $stagingCount"

# ---------------------------------------------------------------------------
# STEP 3 : Insert missing ClassificationCodes for Standards 8-16
# ---------------------------------------------------------------------------
Write-Host ''
Write-Host 'Step 3: Inserting missing ClassificationCodes...' -ForegroundColor Yellow

$newCCCount = Invoke-Scalar $conn @"
DECLARE @n INT = 0;

INSERT INTO ClassificationCodes (StandardID, Code, Name)
SELECT DISTINCT  8, s.Std8_Code,  s.ItemName FROM #MappingStaging s
WHERE s.Std8_Code  IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ClassificationCodes c WHERE c.StandardID= 8 AND c.Code=s.Std8_Code);
SET @n += @@ROWCOUNT;

INSERT INTO ClassificationCodes (StandardID, Code, Name)
SELECT DISTINCT  9, s.Std9_Code,  s.ItemName FROM #MappingStaging s
WHERE s.Std9_Code  IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ClassificationCodes c WHERE c.StandardID= 9 AND c.Code=s.Std9_Code);
SET @n += @@ROWCOUNT;

INSERT INTO ClassificationCodes (StandardID, Code, Name)
SELECT DISTINCT 10, s.Std10_Code, s.ItemName FROM #MappingStaging s
WHERE s.Std10_Code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ClassificationCodes c WHERE c.StandardID=10 AND c.Code=s.Std10_Code);
SET @n += @@ROWCOUNT;

INSERT INTO ClassificationCodes (StandardID, Code, Name)
SELECT DISTINCT 11, s.Std11_Code, s.ItemName FROM #MappingStaging s
WHERE s.Std11_Code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ClassificationCodes c WHERE c.StandardID=11 AND c.Code=s.Std11_Code);
SET @n += @@ROWCOUNT;

INSERT INTO ClassificationCodes (StandardID, Code, Name)
SELECT DISTINCT 12, s.Std12_Code, s.ItemName FROM #MappingStaging s
WHERE s.Std12_Code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ClassificationCodes c WHERE c.StandardID=12 AND c.Code=s.Std12_Code);
SET @n += @@ROWCOUNT;

INSERT INTO ClassificationCodes (StandardID, Code, Name)
SELECT DISTINCT 13, s.Std13_Code, s.ItemName FROM #MappingStaging s
WHERE s.Std13_Code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ClassificationCodes c WHERE c.StandardID=13 AND c.Code=s.Std13_Code);
SET @n += @@ROWCOUNT;

INSERT INTO ClassificationCodes (StandardID, Code, Name)
SELECT DISTINCT 14, s.Std14_Code, s.ItemName FROM #MappingStaging s
WHERE s.Std14_Code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ClassificationCodes c WHERE c.StandardID=14 AND c.Code=s.Std14_Code);
SET @n += @@ROWCOUNT;

INSERT INTO ClassificationCodes (StandardID, Code, Name)
SELECT DISTINCT 15, s.Std15_Code, s.ItemName FROM #MappingStaging s
WHERE s.Std15_Code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ClassificationCodes c WHERE c.StandardID=15 AND c.Code=s.Std15_Code);
SET @n += @@ROWCOUNT;

INSERT INTO ClassificationCodes (StandardID, Code, Name)
SELECT DISTINCT 16, s.Std16_Code, s.ItemName FROM #MappingStaging s
WHERE s.Std16_Code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ClassificationCodes c WHERE c.StandardID=16 AND c.Code=s.Std16_Code);
SET @n += @@ROWCOUNT;

SELECT @n;
"@
Write-Host "  New ClassificationCodes inserted: $newCCCount"

# ---------------------------------------------------------------------------
# STEP 4 : Generate missing crosswalk pairs for Standards 8-16
# ---------------------------------------------------------------------------
Write-Host ''
Write-Host 'Step 4: Generating missing crosswalk pairs (this may take a minute)...' -ForegroundColor Yellow

$newCWCount = Invoke-Scalar $conn @"
-- Build item-code table for items with NO existing std 8-16 crosswalk
IF OBJECT_ID('tempdb..#ItemCodes') IS NOT NULL DROP TABLE #ItemCodes;
CREATE TABLE #ItemCodes (ItemID SMALLINT NOT NULL, StandardID TINYINT NOT NULL, CodeID SMALLINT NOT NULL);

INSERT INTO #ItemCodes (ItemID, StandardID, CodeID)
SELECT s.ItemID,  8, cc.ClassificationCodeID FROM #MappingStaging s JOIN ClassificationCodes cc ON cc.StandardID= 8 AND cc.Code=s.Std8_Code  WHERE s.Std8_Code  IS NOT NULL AND s.ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8)
UNION ALL
SELECT s.ItemID,  9, cc.ClassificationCodeID FROM #MappingStaging s JOIN ClassificationCodes cc ON cc.StandardID= 9 AND cc.Code=s.Std9_Code  WHERE s.Std9_Code  IS NOT NULL AND s.ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8)
UNION ALL
SELECT s.ItemID, 10, cc.ClassificationCodeID FROM #MappingStaging s JOIN ClassificationCodes cc ON cc.StandardID=10 AND cc.Code=s.Std10_Code WHERE s.Std10_Code IS NOT NULL AND s.ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8)
UNION ALL
SELECT s.ItemID, 11, cc.ClassificationCodeID FROM #MappingStaging s JOIN ClassificationCodes cc ON cc.StandardID=11 AND cc.Code=s.Std11_Code WHERE s.Std11_Code IS NOT NULL AND s.ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8)
UNION ALL
SELECT s.ItemID, 12, cc.ClassificationCodeID FROM #MappingStaging s JOIN ClassificationCodes cc ON cc.StandardID=12 AND cc.Code=s.Std12_Code WHERE s.Std12_Code IS NOT NULL AND s.ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8)
UNION ALL
SELECT s.ItemID, 13, cc.ClassificationCodeID FROM #MappingStaging s JOIN ClassificationCodes cc ON cc.StandardID=13 AND cc.Code=s.Std13_Code WHERE s.Std13_Code IS NOT NULL AND s.ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8)
UNION ALL
SELECT s.ItemID, 14, cc.ClassificationCodeID FROM #MappingStaging s JOIN ClassificationCodes cc ON cc.StandardID=14 AND cc.Code=s.Std14_Code WHERE s.Std14_Code IS NOT NULL AND s.ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8)
UNION ALL
SELECT s.ItemID, 15, cc.ClassificationCodeID FROM #MappingStaging s JOIN ClassificationCodes cc ON cc.StandardID=15 AND cc.Code=s.Std15_Code WHERE s.Std15_Code IS NOT NULL AND s.ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8)
UNION ALL
SELECT s.ItemID, 16, cc.ClassificationCodeID FROM #MappingStaging s JOIN ClassificationCodes cc ON cc.StandardID=16 AND cc.Code=s.Std16_Code WHERE s.Std16_Code IS NOT NULL AND s.ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8);

-- Insert all unique ordered pairs as new crosswalks
INSERT INTO Crosswalks (ItemID, SourceSystem, SourceID, TargetSystem, TargetID, AddedDate)
SELECT a.ItemID, a.StandardID, a.CodeID, b.StandardID, b.CodeID, GETUTCDATE()
FROM   #ItemCodes a
JOIN   #ItemCodes b ON b.ItemID = a.ItemID AND b.StandardID > a.StandardID
WHERE  NOT EXISTS (
    SELECT 1 FROM Crosswalks cw
    WHERE  cw.ItemID      = a.ItemID
      AND  cw.SourceSystem = a.StandardID AND cw.SourceID = a.CodeID
      AND  cw.TargetSystem = b.StandardID AND cw.TargetID = b.CodeID);

SELECT @@ROWCOUNT;
"@ -Timeout 600
Write-Host "  New crosswalks inserted: $newCWCount"

# ---------------------------------------------------------------------------
# STEP 5 : Post-run diagnostics
# ---------------------------------------------------------------------------
$postCounts = Invoke-Scalar $conn @"
SELECT
    CAST(MAX(CrosswalkID)  AS NVARCHAR) +
    ' | total CW: '      + CAST(COUNT(*)           AS NVARCHAR) +
    ' | itemsWithIDcw: '  + CAST((SELECT COUNT(DISTINCT ItemID) FROM Crosswalks WHERE SourceSystem>=8) AS NVARCHAR) +
    ' | itemsMissing: '   + CAST((SELECT COUNT(*) FROM Items WHERE ItemID NOT IN (SELECT DISTINCT ItemID FROM Crosswalks WHERE SourceSystem>=8)) AS NVARCHAR) +
    ' | codesStd8to16: '  + CAST((SELECT COUNT(*) FROM ClassificationCodes WHERE StandardID>=8) AS NVARCHAR)
FROM Crosswalks
"@

$conn.Close()

Write-Host ''
Write-Host "POST: $postCounts"
Write-Host ''
Write-Host '=== Complete ===' -ForegroundColor Green
