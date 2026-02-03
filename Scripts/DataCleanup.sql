-- ClassMap Data Cleanup Scripts
-- Run these scripts to fix data integrity issues

-- ============================================
-- 1. BACKUP YOUR DATA FIRST!
-- ============================================
-- Create backup tables before making changes
/*
SELECT * INTO Crosswalks_Backup FROM Crosswalks;
SELECT * INTO ClassificationCodes_Backup FROM ClassificationCodes;
*/

-- ============================================
-- 2. FIND INVALID CROSSWALKS
-- ============================================

-- Find crosswalks with NULL source or target
SELECT 
    CrosswalkID,
    SourceID,
    SourceSystem,
    TargetID,
    TargetSystem,
    'NULL SourceID or TargetID' AS Issue
FROM Crosswalks
WHERE SourceID IS NULL OR TargetID IS NULL;

-- Find crosswalks pointing to non-existent codes
SELECT 
    c.CrosswalkID,
    c.SourceID,
    c.SourceSystem,
    c.TargetID,
    c.TargetSystem,
    CASE 
        WHEN src.ClassificationCodeID IS NULL THEN 'SourceID does not exist'
        WHEN tgt.ClassificationCodeID IS NULL THEN 'TargetID does not exist'
        ELSE 'Both missing'
    END AS Issue
FROM Crosswalks c
LEFT JOIN ClassificationCodes src ON c.SourceID = src.ClassificationCodeID
LEFT JOIN ClassificationCodes tgt ON c.TargetID = tgt.ClassificationCodeID
WHERE src.ClassificationCodeID IS NULL OR tgt.ClassificationCodeID IS NULL;

-- Find crosswalks where StandardID doesn't match System
SELECT 
    c.CrosswalkID,
    c.SourceID,
    c.SourceSystem,
    src.StandardID AS ActualSourceStandard,
    c.TargetID,
    c.TargetSystem,
    tgt.StandardID AS ActualTargetStandard,
    CASE 
        WHEN src.StandardID != c.SourceSystem AND tgt.StandardID != c.TargetSystem 
            THEN 'Both standards mismatch'
        WHEN src.StandardID != c.SourceSystem 
            THEN 'Source standard mismatch'
        WHEN tgt.StandardID != c.TargetSystem 
            THEN 'Target standard mismatch'
    END AS Issue
FROM Crosswalks c
INNER JOIN ClassificationCodes src ON c.SourceID = src.ClassificationCodeID
INNER JOIN ClassificationCodes tgt ON c.TargetID = tgt.ClassificationCodeID
WHERE src.StandardID != c.SourceSystem OR tgt.StandardID != c.TargetSystem;

-- ============================================
-- 3. DELETE INVALID CROSSWALKS
-- ============================================

-- DELETE crosswalks with NULL references (CAUTION!)
/*
DELETE FROM Crosswalks
WHERE SourceID IS NULL OR TargetID IS NULL;
*/

-- DELETE crosswalks pointing to non-existent codes (CAUTION!)
/*
DELETE FROM c
FROM Crosswalks c
LEFT JOIN ClassificationCodes src ON c.SourceID = src.ClassificationCodeID
LEFT JOIN ClassificationCodes tgt ON c.TargetID = tgt.ClassificationCodeID
WHERE src.ClassificationCodeID IS NULL OR tgt.ClassificationCodeID IS NULL;
*/

-- DELETE crosswalks with mismatched standards (CAUTION!)
/*
DELETE FROM c
FROM Crosswalks c
INNER JOIN ClassificationCodes src ON c.SourceID = src.ClassificationCodeID
INNER JOIN ClassificationCodes tgt ON c.TargetID = tgt.ClassificationCodeID
WHERE src.StandardID != c.SourceSystem OR tgt.StandardID != c.TargetSystem;
*/

-- ============================================
-- 4. ALL-IN-ONE CLEANUP (USE WITH CAUTION!)
-- ============================================

-- Delete ALL invalid crosswalks in one statement
/*
DELETE FROM Crosswalks
WHERE 
    -- NULL references
    SourceID IS NULL 
    OR TargetID IS NULL
    -- Non-existent codes
    OR NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE ClassificationCodeID = SourceID)
    OR NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE ClassificationCodeID = TargetID)
    -- Mismatched standards
    OR EXISTS (
        SELECT 1 
        FROM ClassificationCodes src 
        WHERE src.ClassificationCodeID = Crosswalks.SourceID 
        AND src.StandardID != Crosswalks.SourceSystem
    )
    OR EXISTS (
        SELECT 1 
        FROM ClassificationCodes tgt 
        WHERE tgt.ClassificationCodeID = Crosswalks.TargetID 
        AND tgt.StandardID != Crosswalks.TargetSystem
    );
*/

-- ============================================
-- 5. FIND PROBLEMATIC CLASSIFICATION CODES
-- ============================================

-- Find codes with 'undefined' values
SELECT 
    ClassificationCodeID,
    StandardID,
    Code,
    Name,
    'Contains undefined' AS Issue
FROM ClassificationCodes
WHERE Code LIKE '%undefined%' OR Name LIKE '%undefined%';

-- Find codes with empty or NULL values
SELECT 
    ClassificationCodeID,
    StandardID,
    Code,
    Name,
    CASE 
        WHEN Code IS NULL OR Code = '' THEN 'Empty code'
        WHEN Name IS NULL OR Name = '' THEN 'Empty name'
    END AS Issue
FROM ClassificationCodes
WHERE Code IS NULL OR Code = '' OR Name IS NULL OR Name = '';

-- Find codes referencing non-existent standards
SELECT 
    cc.ClassificationCodeID,
    cc.StandardID,
    cc.Code,
    cc.Name,
    'Standard does not exist' AS Issue
FROM ClassificationCodes cc
LEFT JOIN Standards s ON cc.StandardID = s.StandardID
WHERE s.StandardID IS NULL;

-- ============================================
-- 6. DATA QUALITY SUMMARY
-- ============================================

-- Get overall data quality metrics
SELECT 
    'Crosswalks' AS TableName,
    COUNT(*) AS TotalRecords,
    SUM(CASE WHEN SourceID IS NULL OR TargetID IS NULL THEN 1 ELSE 0 END) AS NullReferences,
    SUM(CASE 
        WHEN NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE ClassificationCodeID = SourceID)
             OR NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE ClassificationCodeID = TargetID)
        THEN 1 ELSE 0 
    END) AS NonExistentReferences,
    SUM(CASE 
        WHEN EXISTS (SELECT 1 FROM ClassificationCodes src WHERE src.ClassificationCodeID = Crosswalks.SourceID AND src.StandardID != Crosswalks.SourceSystem)
             OR EXISTS (SELECT 1 FROM ClassificationCodes tgt WHERE tgt.ClassificationCodeID = Crosswalks.TargetID AND tgt.StandardID != Crosswalks.TargetSystem)
        THEN 1 ELSE 0 
    END) AS MismatchedStandards
FROM Crosswalks

UNION ALL

SELECT 
    'ClassificationCodes' AS TableName,
    COUNT(*) AS TotalRecords,
    SUM(CASE WHEN Code IS NULL OR Code = '' OR Name IS NULL OR Name = '' THEN 1 ELSE 0 END) AS EmptyValues,
    SUM(CASE WHEN Code LIKE '%undefined%' OR Name LIKE '%undefined%' THEN 1 ELSE 0 END) AS UndefinedValues,
    SUM(CASE WHEN NOT EXISTS (SELECT 1 FROM Standards WHERE StandardID = ClassificationCodes.StandardID) THEN 1 ELSE 0 END) AS InvalidStandards
FROM ClassificationCodes;

-- ============================================
-- 7. EXPORT INVALID DATA FOR REVIEW
-- ============================================

-- Create a comprehensive report of all invalid crosswalks
SELECT 
    c.CrosswalkID,
    c.ItemID,
    c.SourceSystem,
    s1.StandardNumberDated AS SourceStandardName,
    c.SourceID,
    src.Code AS SourceCode,
    src.Name AS SourceName,
    src.StandardID AS ActualSourceStandardID,
    c.TargetSystem,
    s2.StandardNumberDated AS TargetStandardName,
    c.TargetID,
    tgt.Code AS TargetCode,
    tgt.Name AS TargetName,
    tgt.StandardID AS ActualTargetStandardID,
    c.RelationshipType,
    CASE 
        WHEN c.SourceID IS NULL THEN 'NULL SourceID; '
        ELSE ''
    END +
    CASE 
        WHEN c.TargetID IS NULL THEN 'NULL TargetID; '
        ELSE ''
    END +
    CASE 
        WHEN src.ClassificationCodeID IS NULL AND c.SourceID IS NOT NULL THEN 'SourceID does not exist; '
        ELSE ''
    END +
    CASE 
        WHEN tgt.ClassificationCodeID IS NULL AND c.TargetID IS NOT NULL THEN 'TargetID does not exist; '
        ELSE ''
    END +
    CASE 
        WHEN src.StandardID IS NOT NULL AND src.StandardID != c.SourceSystem THEN 'Source standard mismatch; '
        ELSE ''
    END +
    CASE 
        WHEN tgt.StandardID IS NOT NULL AND tgt.StandardID != c.TargetSystem THEN 'Target standard mismatch; '
        ELSE ''
    END AS Issues
FROM Crosswalks c
LEFT JOIN ClassificationCodes src ON c.SourceID = src.ClassificationCodeID
LEFT JOIN ClassificationCodes tgt ON c.TargetID = tgt.ClassificationCodeID
LEFT JOIN Standards s1 ON c.SourceSystem = s1.StandardID
LEFT JOIN Standards s2 ON c.TargetSystem = s2.StandardID
WHERE 
    c.SourceID IS NULL 
    OR c.TargetID IS NULL
    OR src.ClassificationCodeID IS NULL 
    OR tgt.ClassificationCodeID IS NULL
    OR (src.StandardID IS NOT NULL AND src.StandardID != c.SourceSystem)
    OR (tgt.StandardID IS NOT NULL AND tgt.StandardID != c.TargetSystem)
ORDER BY c.CrosswalkID;
