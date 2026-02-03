-- ================================================================
-- Add RDS (Reference Designation System) to ClassMap
-- ISO 81346 - Reference designation system for technical systems
-- ================================================================

USE [ClassMap]
GO

PRINT 'Adding RDS (Reference Designation System) to ClassMap...'
GO

-- ================================================================
-- STEP 1: Add RDS as a Standard
-- ================================================================

PRINT 'Adding RDS standard...'
GO

-- Check if RDS already exists
IF NOT EXISTS (SELECT 1 FROM Standards WHERE StandardNumber = 'ISO 81346')
BEGIN
    INSERT INTO Standards (StandardNumber, Name, Version, PublicationDate, Description)
    VALUES (
        'ISO 81346',
        'RDS - Reference Designation System',
        '2022',
        '2022-01-01',
        'International standard for reference designation of technical systems and their components. Widely used for MEP (Mechanical, Electrical, Plumbing) equipment identification in building services.'
    );
    
    PRINT '? RDS standard added successfully'
    PRINT '  Standard ID: ' + CAST(SCOPE_IDENTITY() AS NVARCHAR)
END
ELSE
BEGIN
    PRINT '- RDS standard already exists'
END
GO

-- ================================================================
-- STEP 2: Add Common RDS Classification Codes
-- ================================================================

PRINT 'Adding RDS classification codes...'
GO

DECLARE @rdsStandardId INT;
SELECT @rdsStandardId = StandardID FROM Standards WHERE StandardNumber = 'ISO 81346';

IF @rdsStandardId IS NOT NULL
BEGIN
    -- Main Categories (Level 1)
    
    -- Function Aspect (=)
    IF NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=')
    BEGIN
        INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
        VALUES (@rdsStandardId, '=', 'Function Aspect', 'Functional designation - what the object does');
    END
    
    -- Product Aspect (-)
    IF NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-')
    BEGIN
        INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
        VALUES (@rdsStandardId, '-', 'Product Aspect', 'Product designation - what the object is');
    END
    
    -- Location Aspect (+)
    IF NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '+')
    BEGIN
        INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
        VALUES (@rdsStandardId, '+', 'Location Aspect', 'Location designation - where the object is located');
    END
    
    -- ============================================================
    -- Function Aspect Codes (=)
    -- ============================================================
    
    -- HVAC Functions
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=A', 'Air Treatment', 'Air conditioning, ventilation, heating'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=A');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=B', 'Building Services Control', 'Control and automation systems'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=B');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=C', 'Cooling', 'Cooling and refrigeration systems'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=C');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=D', 'Water Distribution', 'Domestic and service water systems'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=D');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=E', 'Electrical Power', 'Electrical power distribution and supply'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=E');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=F', 'Fire Protection', 'Fire detection and suppression systems'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=F');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=G', 'Gas Distribution', 'Gas supply and distribution'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=G');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=H', 'Heating', 'Heating systems and heat distribution'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=H');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=J', 'Communication', 'Communication and telecommunication'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=J');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=K', 'Compressed Air', 'Compressed air systems'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=K');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=L', 'Lighting', 'Lighting and illumination systems'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=L');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=M', 'Mechanical Services', 'Mechanical systems and equipment'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=M');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=N', 'Security', 'Security and access control systems'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=N');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=P', 'Plumbing', 'Plumbing and sanitary systems'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=P');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=R', 'Drainage', 'Drainage and wastewater systems'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=R');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=S', 'Sanitation', 'Sanitation and waste handling'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=S');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=T', 'Telecommunications', 'Telecommunications infrastructure'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=T');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '=V', 'Vertical Transport', 'Elevators, escalators, lifts'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '=V');
    
    -- ============================================================
    -- Product Aspect Codes (-) - Common Equipment
    -- ============================================================
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-B', 'Boiler', 'Heating boiler'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-B');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-C', 'Chiller', 'Cooling chiller unit'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-C');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-D', 'Damper', 'Air flow control damper'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-D');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-F', 'Fan', 'Ventilation fan'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-F');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-P', 'Pump', 'Fluid circulation pump'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-P');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-R', 'Radiator', 'Heat radiator'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-R');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-T', 'Tank', 'Storage tank'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-T');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-V', 'Valve', 'Flow control valve'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-V');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-AHU', 'Air Handling Unit', 'Complete air handling unit'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-AHU');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-FCU', 'Fan Coil Unit', 'Fan coil heating/cooling unit'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-FCU');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '-VAV', 'VAV Box', 'Variable Air Volume terminal unit'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '-VAV');
    
    -- ============================================================
    -- Location Aspect Codes (+)
    -- ============================================================
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '+01', 'Ground Floor', 'Building level 1 (ground floor)'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '+01');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '+02', 'First Floor', 'Building level 2 (first floor)'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '+02');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '+B01', 'Basement 1', 'Below ground level 1'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '+B01');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '+RF', 'Roof', 'Roof level'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '+RF');
    
    INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
    SELECT @rdsStandardId, '+TR', 'Technical Room', 'Technical/plant room'
    WHERE NOT EXISTS (SELECT 1 FROM ClassificationCodes WHERE StandardID = @rdsStandardId AND Code = '+TR');
    
    PRINT '? ' + CAST(@@ROWCOUNT AS NVARCHAR) + ' RDS codes added'
END
ELSE
BEGIN
    PRINT '? Could not find RDS standard - codes not added'
END
GO

-- ================================================================
-- STEP 3: Create RDS to IFC Crosswalks
-- ================================================================

PRINT 'Creating RDS to IFC crosswalks...'
GO

DECLARE @rdsStdId INT, @ifcStdId INT;
SELECT @rdsStdId = StandardID FROM Standards WHERE StandardNumber = 'ISO 81346';
SELECT @ifcStdId = StandardID FROM Standards WHERE StandardNumber LIKE 'IFC%' OR StandardNumber LIKE 'ISO 16739%';

IF @rdsStdId IS NOT NULL AND @ifcStdId IS NOT NULL
BEGIN
    DECLARE @rdsCodeId INT, @ifcCodeId INT;
    
    -- Map RDS -AHU to IfcUnitaryEquipment
    SELECT @rdsCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @rdsStdId AND Code = '-AHU';
    SELECT @ifcCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @ifcStdId AND Code = 'IfcUnitaryEquipment';
    
    IF @rdsCodeId IS NOT NULL AND @ifcCodeId IS NOT NULL
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM Crosswalks WHERE SourceCodeID = @rdsCodeId AND TargetCodeID = @ifcCodeId)
        BEGIN
            INSERT INTO Crosswalks (SourceSystemID, SourceCodeID, TargetSystemID, TargetCodeID, RelationshipType, Notes)
            VALUES (@rdsStdId, @rdsCodeId, @ifcStdId, @ifcCodeId, 'equivalent', 'RDS Air Handling Unit maps to IFC Unitary Equipment');
        END
    END
    
    -- Map RDS -P to IfcPump
    SELECT @rdsCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @rdsStdId AND Code = '-P';
    SELECT @ifcCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @ifcStdId AND Code = 'IfcPump';
    
    IF @rdsCodeId IS NOT NULL AND @ifcCodeId IS NOT NULL
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM Crosswalks WHERE SourceCodeID = @rdsCodeId AND TargetCodeID = @ifcCodeId)
        BEGIN
            INSERT INTO Crosswalks (SourceSystemID, SourceCodeID, TargetSystemID, TargetCodeID, RelationshipType, Notes)
            VALUES (@rdsStdId, @rdsCodeId, @ifcStdId, @ifcCodeId, 'equivalent', 'RDS Pump maps to IFC Pump entity');
        END
    END
    
    -- Map RDS -F to IfcFan
    SELECT @rdsCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @rdsStdId AND Code = '-F';
    SELECT @ifcCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @ifcStdId AND Code = 'IfcFan';
    
    IF @rdsCodeId IS NOT NULL AND @ifcCodeId IS NOT NULL
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM Crosswalks WHERE SourceCodeID = @rdsCodeId AND TargetCodeID = @ifcCodeId)
        BEGIN
            INSERT INTO Crosswalks (SourceSystemID, SourceCodeID, TargetSystemID, TargetCodeID, RelationshipType, Notes)
            VALUES (@rdsStdId, @rdsCodeId, @ifcStdId, @ifcCodeId, 'equivalent', 'RDS Fan maps to IFC Fan entity');
        END
    END
    
    -- Map RDS -V to IfcValve
    SELECT @rdsCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @rdsStdId AND Code = '-V';
    SELECT @ifcCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @ifcStdId AND Code = 'IfcValve';
    
    IF @rdsCodeId IS NOT NULL AND @ifcCodeId IS NOT NULL
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM Crosswalks WHERE SourceCodeID = @rdsCodeId AND TargetCodeID = @ifcCodeId)
        BEGIN
            INSERT INTO Crosswalks (SourceSystemID, SourceCodeID, TargetSystemID, TargetCodeID, RelationshipType, Notes)
            VALUES (@rdsStdId, @rdsCodeId, @ifcStdId, @ifcCodeId, 'equivalent', 'RDS Valve maps to IFC Valve entity');
        END
    END
    
    -- Map RDS -B to IfcBoiler
    SELECT @rdsCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @rdsStdId AND Code = '-B';
    SELECT @ifcCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @ifcStdId AND Code = 'IfcBoiler';
    
    IF @rdsCodeId IS NOT NULL AND @ifcCodeId IS NOT NULL
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM Crosswalks WHERE SourceCodeID = @rdsCodeId AND TargetCodeID = @ifcCodeId)
        BEGIN
            INSERT INTO Crosswalks (SourceSystemID, SourceCodeID, TargetSystemID, TargetCodeID, RelationshipType, Notes)
            VALUES (@rdsStdId, @rdsCodeId, @ifcStdId, @ifcCodeId, 'equivalent', 'RDS Boiler maps to IFC Boiler entity');
        END
    END
    
    -- Map RDS -C to IfcChiller
    SELECT @rdsCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @rdsStdId AND Code = '-C';
    SELECT @ifcCodeId = CodeID FROM ClassificationCodes WHERE StandardID = @ifcStdId AND Code = 'IfcChiller';
    
    IF @rdsCodeId IS NOT NULL AND @ifcCodeId IS NOT NULL
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM Crosswalks WHERE SourceCodeID = @rdsCodeId AND TargetCodeID = @ifcCodeId)
        BEGIN
            INSERT INTO Crosswalks (SourceSystemID, SourceCodeID, TargetSystemID, TargetCodeID, RelationshipType, Notes)
            VALUES (@rdsStdId, @rdsCodeId, @ifcStdId, @ifcCodeId, 'equivalent', 'RDS Chiller maps to IFC Chiller entity');
        END
    END
    
    PRINT '? RDS to IFC crosswalks created'
END
ELSE
BEGIN
    IF @rdsStdId IS NULL PRINT '? RDS standard not found'
    IF @ifcStdId IS NULL PRINT '? IFC standard not found'
END
GO

-- ================================================================
-- STEP 4: Display Results
-- ================================================================

PRINT ''
PRINT '================================================================'
PRINT 'RDS SETUP SUMMARY:'
PRINT '================================================================'
GO

SELECT 
    s.StandardNumber,
    s.Name,
    s.Version,
    COUNT(cc.CodeID) AS [Total Codes]
FROM Standards s
LEFT JOIN ClassificationCodes cc ON s.StandardID = cc.StandardID
WHERE s.StandardNumber = 'ISO 81346'
GROUP BY s.StandardNumber, s.Name, s.Version;
GO

PRINT ''
PRINT 'RDS Function Codes (sample):'
SELECT TOP 5 Code, Name FROM ClassificationCodes 
WHERE StandardID = (SELECT StandardID FROM Standards WHERE StandardNumber = 'ISO 81346')
AND Code LIKE '=%'
ORDER BY Code;
GO

PRINT ''
PRINT 'RDS Product Codes (sample):'
SELECT TOP 5 Code, Name FROM ClassificationCodes 
WHERE StandardID = (SELECT StandardID FROM Standards WHERE StandardNumber = 'ISO 81346')
AND Code LIKE '-%'
ORDER BY Code;
GO

PRINT ''
PRINT '================================================================'
PRINT 'RDS SETUP COMPLETE!'
PRINT '================================================================'
PRINT ''
PRINT 'Next steps:'
PRINT '1. Use Database Admin ? Bulk Import to add more RDS codes'
PRINT '2. Create additional crosswalks in Relationship Builder'
PRINT '3. Use Translator to map between RDS and IFC'
PRINT '4. Apply RDS codes to your building elements'
PRINT ''
PRINT 'Documentation: See RDS_IFC_INTEGRATION_GUIDE.md'
PRINT ''
GO
