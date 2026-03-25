-- ============================================================
-- Fix_Missing_Crosswalks.sql
--
-- Problem:  CrosswalkID was SMALLINT (max 32 767).  The import
--           stopped exactly at 32 767, leaving 3 812 items with
--           no crosswalks for Standards 8-16.
--
-- What this script does:
--   1. Shows a pre-run diagnostic snapshot.
--   2. Backs up the current Crosswalks table.
--   3. Recreates Crosswalks with CrosswalkID as INT IDENTITY.
--   4-6. Data fix: run Fix_Missing_Crosswalk_Data.ps1 (see note below).
--   7. Creates __EFMigrationsHistory and marks all migrations applied.
--   3. Recreates Crosswalks with CrosswalkID as INT IDENTITY.
--   4. Loads Data\Mapping.csv into a staging table.
--   5. Inserts any missing ClassificationCodes for Stds 8-16.
--   6. Generates all missing crosswalk pairs for Stds 8-16.
--   7. Shows a post-run diagnostic snapshot.
--
-- Run against:  (localdb)\MSSQLLocalDB  /  ClassificationMapping
-- ============================================================

USE [ClassificationMapping];
GO

-- ============================================================
-- STEP 0 : Pre-run diagnostics
-- ============================================================
PRINT '=== PRE-RUN DIAGNOSTICS ===';
SELECT
    MAX(CrosswalkID)                                              AS MaxCrosswalkID,
    COUNT(*)                                                      AS TotalCrosswalks,
    (SELECT COUNT(*) FROM Items)                                  AS TotalItems,
    (SELECT COUNT(DISTINCT ItemID)
       FROM Crosswalks WHERE SourceSystem >= 8)                   AS ItemsWithIDCrosswalks,
    (SELECT COUNT(*) FROM Items
      WHERE ItemID NOT IN
            (SELECT DISTINCT ItemID FROM Crosswalks
              WHERE SourceSystem >= 8))                           AS ItemsMissingIDCrosswalks,
    (SELECT COUNT(*) FROM ClassificationCodes WHERE StandardID >= 8)
                                                                  AS CodesForStd8to16
FROM Crosswalks;
GO

-- ============================================================
-- STEP 1 : Backup current Crosswalks data
-- ============================================================
IF OBJECT_ID('Crosswalks_Backup') IS NOT NULL
    DROP TABLE Crosswalks_Backup;

SELECT * INTO Crosswalks_Backup FROM Crosswalks;
DECLARE @backupCount INT = @@ROWCOUNT;
PRINT 'Backup created in Crosswalks_Backup  (' +
      CAST(@backupCount AS NVARCHAR) + ' rows)';
GO

-- ============================================================
-- STEP 2 : Recreate Crosswalks with CrosswalkID as INT
--          (SQL Server does not allow ALTER COLUMN on IDENTITY;
--           table recreation is the reliable approach.)
--          Skipped automatically if already INT.
-- ============================================================
IF EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE  TABLE_NAME  = 'Crosswalks'
      AND  COLUMN_NAME = 'CrosswalkID'
      AND  DATA_TYPE   = 'int')
BEGIN
    PRINT 'Step 2 skipped: CrosswalkID is already INT.';
END
ELSE
BEGIN
    PRINT 'Recreating Crosswalks table with INT CrosswalkID...';
END
GO

-- Only execute the recreation when NOT already INT
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE  TABLE_NAME  = 'Crosswalks'
      AND  COLUMN_NAME = 'CrosswalkID'
      AND  DATA_TYPE   = 'int')
BEGIN

-- 2a. Create new table with INT IDENTITY
CREATE TABLE Crosswalks_New (
    CrosswalkID      INT           NOT NULL IDENTITY(1,1),
    ItemID           SMALLINT      NOT NULL,
    SourceSystem     TINYINT       NOT NULL,
    SourceID         SMALLINT          NULL,
    TargetSystem     TINYINT       NOT NULL,
    TargetID         SMALLINT          NULL,
    RelationshipType NVARCHAR(MAX)     NULL,
    AddedDate        DATETIME2         NULL,
    Notes            NVARCHAR(MAX)     NULL,
    CONSTRAINT PK_Crosswalks_New PRIMARY KEY (CrosswalkID)
);

-- 2b. Copy existing rows (preserve original CrosswalkID values)
SET IDENTITY_INSERT Crosswalks_New ON;

DECLARE @cwCopied INT;
INSERT INTO Crosswalks_New
    (CrosswalkID, ItemID, SourceSystem, SourceID,
     TargetSystem, TargetID, RelationshipType, AddedDate, Notes)
SELECT
    CrosswalkID, ItemID, SourceSystem, SourceID,
    TargetSystem, TargetID, RelationshipType, AddedDate, Notes
FROM Crosswalks;
SET @cwCopied = @@ROWCOUNT;

SET IDENTITY_INSERT Crosswalks_New OFF;
PRINT 'Copied ' + CAST(@cwCopied AS NVARCHAR) + ' rows into Crosswalks_New';

-- 2c. Reseed identity so it continues from the current maximum
DECLARE @maxCW INT = (SELECT ISNULL(MAX(CrosswalkID), 0) FROM Crosswalks_New);
DBCC CHECKIDENT('Crosswalks_New', RESEED, @maxCW);

-- 2d. Swap tables
DROP TABLE Crosswalks;
EXEC sp_rename 'Crosswalks_New',    'Crosswalks';
EXEC sp_rename 'PK_Crosswalks_New', 'PK_Crosswalks', 'OBJECT';

PRINT 'Crosswalks table now uses INT CrosswalkID. New max will exceed 2 billion.';

END -- end of IF NOT EXISTS (already INT) block
GO

-- ============================================================
-- STEPS 3-6 : Data fix (ClassificationCodes + Crosswalks)
-- ============================================================
-- NOTE: BULK INSERT cannot handle RFC 4180 quoted fields that contain
-- the semicolon delimiter (e.g. item name "Innervegg; 100 mm stender...").
-- The data portion of this fix is therefore handled by the companion
-- PowerShell script:
--
--   Scripts\Fix_Missing_Crosswalk_Data.ps1
--
-- Run it from PowerShell after this SQL script has completed:
--
--   cd "C:\Users\StefanBækJensen\source\repos\ClassMap0.1"
--   .\Scripts\Fix_Missing_Crosswalk_Data.ps1
--
-- The PowerShell script:
--   3. Loads Mapping.csv via Import-Csv (handles quoted fields).
--   4. Inserts missing ClassificationCodes for Standards 8-16.
--   5. Generates all missing crosswalk pairs.
--   6. Prints before/after counts.
-- ============================================================

-- ============================================================
-- STEP 7 : Reconcile EF Core migrations
--          Creates __EFMigrationsHistory so that
--          "dotnet ef database update" is safe to use going forward.
--          All four migrations were already applied manually;
--          this just registers that fact.
-- ============================================================
IF OBJECT_ID('__EFMigrationsHistory') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId]    nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32)  NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );

    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion]) VALUES
        ('20250326153149_AddApiKey',                    '9.0.3'),
        ('20250327204536_CreateUserTable',              '9.0.3'),
        ('20250327204915_CreateFailedLoginAttemtTable', '9.0.3'),
        ('20260321153112_ChangeCrosswalkIdToInt',        '9.0.3');

    PRINT 'Step 7: __EFMigrationsHistory created and all 4 migrations marked applied.';
END
ELSE
BEGIN
    PRINT 'Step 7 skipped: __EFMigrationsHistory already exists.';
END
GO

-- PowerShell script:
--
--   Scripts\Fix_Missing_Crosswalk_Data.ps1
--
-- Run it from PowerShell after this SQL script has completed:
--
--   cd "C:\Users\StefanBækJensen\source\repos\ClassMap0.1"
--   .\Scripts\Fix_Missing_Crosswalk_Data.ps1
--
-- The PowerShell script:
--   3. Loads Mapping.csv via Import-Csv (handles quoted fields).
--   4. Inserts missing ClassificationCodes for Standards 8-16.
--   5. Generates all missing crosswalk pairs.
--   6. Prints before/after counts.
-- ============================================================

