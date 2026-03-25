-- ============================================================
-- Fix_Missing_Std1to7_Crosswalks.sql
--
-- Problem:  The original import only stored "chain" crosswalks between
--           Standards 1-7 (adjacent pairs only, e.g. Std4→Std1, Std1→Std6).
--           All 4,211 items are missing the full pairwise crosswalk graph.
--           Diagnostic:  284,764 pairs absent out of an expected total.
--
-- What this script does:
--   1. Shows a pre-run diagnostic snapshot.
--   2. Creates indexes that both speed up this insert AND the
--      GET /api/Crosswalks/byCode/{id} API endpoint permanently.
--   3. Collects all (ItemID, StandardID, CodeID) for Standards 1-7
--      from the existing Crosswalks table (no CSV needed).
--   4. Inserts every missing ordered pair (SourceSystem < TargetSystem).
--   5. Shows a post-run diagnostic snapshot.
--
-- Run against:  (localdb)\MSSQLLocalDB  /  ClassificationMapping
-- ============================================================

USE [ClassificationMapping];
GO

-- ============================================================
-- STEP 1 : Pre-run diagnostics
-- ============================================================
PRINT '=== PRE-RUN DIAGNOSTICS ===';
SELECT
    (SELECT COUNT(*) FROM Crosswalks
      WHERE SourceSystem BETWEEN 1 AND 7
        AND TargetSystem BETWEEN 1 AND 7)        AS Current_1to7_Crosswalks,
    (SELECT COUNT(*) FROM Crosswalks)             AS Total_All_Crosswalks,
    (SELECT MAX(CrosswalkID) FROM Crosswalks)     AS Max_CrosswalkID;
GO

-- ============================================================
-- STEP 2 : Create indexes
--   a) IX_Crosswalks_SourceID  — speeds up byCode WHERE SourceID = @id
--   b) IX_Crosswalks_TargetID  — speeds up byCode WHERE TargetID = @id
--   c) IX_Crosswalks_ItemSystems — speeds up the NOT EXISTS duplicate check
-- ============================================================
PRINT 'Step 2: Creating indexes...';

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE  name = 'IX_Crosswalks_SourceID'
      AND  OBJECT_NAME(object_id) = 'Crosswalks')
BEGIN
    CREATE NONCLUSTERED INDEX IX_Crosswalks_SourceID
        ON Crosswalks (SourceID)
        INCLUDE (TargetID, RelationshipType);
    PRINT '  Created IX_Crosswalks_SourceID';
END
ELSE
    PRINT '  IX_Crosswalks_SourceID already exists — skipped.';

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE  name = 'IX_Crosswalks_TargetID'
      AND  OBJECT_NAME(object_id) = 'Crosswalks')
BEGIN
    CREATE NONCLUSTERED INDEX IX_Crosswalks_TargetID
        ON Crosswalks (TargetID)
        INCLUDE (SourceID, RelationshipType);
    PRINT '  Created IX_Crosswalks_TargetID';
END
ELSE
    PRINT '  IX_Crosswalks_TargetID already exists — skipped.';

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE  name = 'IX_Crosswalks_ItemSystems'
      AND  OBJECT_NAME(object_id) = 'Crosswalks')
BEGIN
    CREATE NONCLUSTERED INDEX IX_Crosswalks_ItemSystems
        ON Crosswalks (ItemID, SourceSystem, SourceID, TargetSystem, TargetID);
    PRINT '  Created IX_Crosswalks_ItemSystems';
END
ELSE
    PRINT '  IX_Crosswalks_ItemSystems already exists — skipped.';
GO

-- ============================================================
-- STEP 3 : Collect all Standards 1-7 codes from existing data
-- ============================================================
PRINT 'Step 3: Building Standards 1-7 code table...';

IF OBJECT_ID('tempdb..#AllCodes_1to7') IS NOT NULL
    DROP TABLE #AllCodes_1to7;

CREATE TABLE #AllCodes_1to7 (
    ItemID     SMALLINT NOT NULL,
    StandardID TINYINT  NOT NULL,
    CodeID     SMALLINT NOT NULL
);

-- Collect every (item, standard, code) that appears as either source or target
INSERT INTO #AllCodes_1to7 (ItemID, StandardID, CodeID)
SELECT DISTINCT ItemID, SourceSystem, SourceID
  FROM Crosswalks
 WHERE SourceSystem BETWEEN 1 AND 7
   AND SourceID IS NOT NULL
UNION
SELECT DISTINCT ItemID, TargetSystem, TargetID
  FROM Crosswalks
 WHERE TargetSystem BETWEEN 1 AND 7
   AND TargetID IS NOT NULL;

DECLARE @codeCount INT = @@ROWCOUNT;
PRINT '  Codes collected: ' + CAST(@codeCount AS NVARCHAR);

CREATE NONCLUSTERED INDEX IX_AllCodes_1to7_Item
    ON #AllCodes_1to7 (ItemID, StandardID);
GO

-- ============================================================
-- STEP 4 : Insert all missing pairwise crosswalks (Std1 < Std2)
-- ============================================================
PRINT 'Step 4: Inserting missing Standard 1-7 crosswalk pairs...';

INSERT INTO Crosswalks
    (ItemID, SourceSystem, SourceID, TargetSystem, TargetID, AddedDate)
SELECT
    a.ItemID,
    a.StandardID,
    a.CodeID,
    b.StandardID,
    b.CodeID,
    GETUTCDATE()
FROM   #AllCodes_1to7 a
JOIN   #AllCodes_1to7 b
    ON  b.ItemID     = a.ItemID
    AND b.StandardID > a.StandardID
WHERE  NOT EXISTS (
    SELECT 1
    FROM   Crosswalks cw
    WHERE  cw.ItemID       = a.ItemID
      AND  cw.SourceSystem = a.StandardID
      AND  cw.SourceID     = a.CodeID
      AND  cw.TargetSystem = b.StandardID
      AND  cw.TargetID     = b.CodeID);

DECLARE @inserted INT = @@ROWCOUNT;
PRINT '  New crosswalks inserted: ' + CAST(@inserted AS NVARCHAR);
GO

-- ============================================================
-- STEP 5 : Post-run diagnostics
-- ============================================================
PRINT '=== POST-RUN DIAGNOSTICS ===';
SELECT
    (SELECT COUNT(*) FROM Crosswalks
      WHERE SourceSystem BETWEEN 1 AND 7
        AND TargetSystem BETWEEN 1 AND 7)        AS Final_1to7_Crosswalks,
    (SELECT COUNT(*) FROM Crosswalks)             AS Total_All_Crosswalks,
    (SELECT MAX(CrosswalkID) FROM Crosswalks)     AS Max_CrosswalkID;
GO
