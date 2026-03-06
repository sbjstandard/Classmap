# ?? RDS Support Added to ClassMap!

## What's New

ClassMap now supports **RDS (Reference Designation System - ISO 81346)** for MEP equipment classification in IFC models!

---

## ?? What Was Created

### 1. **Setup Script**
- **File**: `Scripts/AddRDSStandard.sql`
- **Purpose**: Adds RDS standard and codes to database
- **Runtime**: ~30 seconds
- **Adds**: 50+ RDS codes + IFC crosswalks

### 2. **Integration Guide**
- **File**: `RDS_IFC_INTEGRATION_GUIDE.md`
- **Content**: Complete guide for using RDS with IFC
- **Topics**:
  - What is RDS?
  - How to use in IFC models
  - ClassMap workflows
  - Code examples
  - Best practices

### 3. **Import Template**
- **File**: `Templates/RDS_Import_Template.csv`
- **Purpose**: Bulk import additional RDS codes
- **Contains**: 100+ common RDS codes ready to import

### 4. **Quick Reference**
- **File**: `RDS_QUICK_REFERENCE.md`
- **Purpose**: Quick lookup for common RDS codes
- **Format**: Tables and examples for fast reference

---

## ?? How to Use

### Quick Start (5 minutes)

```bash
# Step 1: Run setup script
# Open SQL Server Management Studio
# Run: Scripts/AddRDSStandard.sql

# Step 2: Verify in ClassMap
# Open ClassMap ? Classification Browser
# Select Standard: ISO 81346 (RDS)
# Browse available codes

# Step 3: Translate IFC to RDS
# Open ClassMap ? Translator
# Source: IFC 4.3
# Code: IfcPump
# Target: ISO 81346
# Result: -P (Pump)
```

---

## ?? What RDS Does

### The Three Aspects

```
RDS Code = Function + Product + Location

Example: =H-P+B01
  =H    ? Heating system (Function)
  -P    ? Pump (Product)  
  +B01  ? Basement 1 (Location)

= "Heating Pump in Basement 1"
```

### Why Use RDS?

? **Standardized** - ISO 81346 international standard  
? **Multi-Discipline** - Works for HVAC, electrical, plumbing  
? **IFC Compatible** - Maps to IFC entities  
? **Asset Management** - Track equipment by type & location  
? **Consistent Naming** - No more "Pump_01", "Pump_02"...  

---

## ?? Common RDS Codes

### Functions (=)
```
=A  Air Treatment (HVAC)
=E  Electrical Power
=F  Fire Protection
=H  Heating
=L  Lighting
=P  Plumbing
=V  Vertical Transport (Elevators)
```

### Products (-)
```
-AHU  Air Handling Unit ? IfcUnitaryEquipment
-B    Boiler ? IfcBoiler
-C    Chiller ? IfcChiller
-F    Fan ? IfcFan
-P    Pump ? IfcPump
-V    Valve ? IfcValve
```

### Complete Examples
```
=H-P+B01   Heating Pump in Basement
=A-AHU+RF  Air Handler on Roof
=F-V+TR    Fire Valve in Tech Room
=E-DB+01   Electrical Panel on Ground Floor
```

---

## ?? ClassMap Features for RDS

### 1. Classification Browser
**Browse all RDS codes by category**
- View function codes (=)
- View product codes (-)
- View location codes (+)

### 2. Translator
**Translate between IFC and RDS**
```
Input:  IFC 4.3 ? IfcPump
Output: ISO 81346 ? -P (Pump)
```

### 3. Code Mapper
**Map codes across standards**
```
RDS -P ? IFC IfcPump ? OmniClass 23-31 11 11
```

### 4. Bulk Import
**Import custom RDS codes**
- Use template: `Templates/RDS_Import_Template.csv`
- Add project-specific codes
- Import via Database Admin

---

## ?? Use Cases

### 1. BIM Naming Convention
**Before**: "Pump_01", "Pump_02", "Pump_03"  
**After**: "=H-P+B01", "=C-P+RF", "=P-P+01"  

Each code tells you:
- What it does (function)
- What it is (product)
- Where it is (location)

### 2. IFC Export with Classification
```ifc
#100=IFCPUMP('guid',#5,'Heating Pump',$,$,#10,#11,$,$);
#101=IFCCLASSIFICATIONREFERENCE('=H-P+B01',$,'Heating Pump',#102);
#102=IFCCLASSIFICATION('ISO 81346','2022','RDS',$,$,$);
```

### 3. Asset Management
Import RDS-classified IFC into CAFM:
- Equipment ID = RDS code
- Location = extracted from code (+)
- Type = extracted from code (-)

### 4. Cross-System Mapping
Map your internal codes to RDS:
```
Your Code    ? RDS Code   ? IFC Entity
"HP-001"     ? =H-P+B01   ? IfcPump
"AHU-RF-01"  ? =A-AHU+RF  ? IfcUnitaryEquipment
```

---

## ?? Documentation

### Quick Reference
- **RDS_QUICK_REFERENCE.md** - Fast lookup tables

### Complete Guide
- **RDS_IFC_INTEGRATION_GUIDE.md** - Full documentation
  - What is RDS?
  - How to use with IFC
  - Code structure
  - BIM workflows
  - Python examples
  - Best practices

### Templates
- **RDS_Import_Template.csv** - Bulk import template

### Scripts
- **AddRDSStandard.sql** - Database setup

---

## ?? Example Workflows

### Workflow 1: Find RDS for IFC Element
```
1. Open Translator
2. Source: IFC 4.3
3. Code: IfcBoiler
4. Target: ISO 81346
5. Result: -B
6. Add function: =H (heating) ? =H-B
7. Add location: +PR (plant room) ? =H-B+PR
```

### Workflow 2: Add RDS to Revit Elements
```
1. Select pump in Revit
2. Use ClassMap to find code: =H-P
3. Add location: +B01
4. Set Classification: ISO 81346 = =H-P+B01
5. Export to IFC
6. RDS code included in IFC file
```

### Workflow 3: Batch Classification
```
1. Export equipment list from BIM
2. Use ClassMap Translator API to get RDS codes
3. Create mapping: Equipment ID ? RDS Code
4. Import back into BIM
5. Export IFC with all RDS classifications
```

---

## ? What's Included in Setup

Running `Scripts/AddRDSStandard.sql` adds:

### Standard
- **ISO 81346** - RDS Reference Designation System

### Function Codes (~20)
- =A, =B, =C, =D, =E, =F, =G, =H, =J, =K, =L, =M, =N, =P, =R, =S, =T, =V

### Product Codes (~15)
- -AHU, -B, -C, -D, -F, -FCU, -P, -R, -T, -V, -VAV, and more

### Location Codes (~10)
- +B01, +01, +02, +03, +RF, +TR, and more

### IFC Crosswalks (~10)
- RDS ? IFC entity mappings for common equipment

---

## ?? Getting Started

### 1. Setup (5 min)
```sql
-- Run in SQL Server Management Studio
USE ClassMap
GO
-- Execute: Scripts/AddRDSStandard.sql
```

### 2. Verify (1 min)
```sql
-- Check RDS was added
SELECT * FROM Standards WHERE StandardNumber = 'ISO 81346';

-- Check codes
SELECT Code, Name FROM ClassificationCodes 
WHERE StandardID = (SELECT StandardID FROM Standards WHERE StandardNumber = 'ISO 81346')
ORDER BY Code;
```

### 3. Use (immediate)
- **Browse**: Classification Browser ? ISO 81346
- **Translate**: Translator ? IFC ? RDS
- **Map**: Code Mapper ? Cross-standard mapping

---

## ?? Need More Codes?

### Option 1: Use Import Template
```
1. Open Templates/RDS_Import_Template.csv
2. Add your codes
3. Save as CSV
4. Database Admin ? Bulk Import
5. Upload file
```

### Option 2: Add Manually
```
1. Database Admin ? Quick Add Code
2. Standard: ISO 81346
3. Code: -XX
4. Name: Your equipment
5. Save
```

### Option 3: SQL Insert
```sql
DECLARE @stdId INT = (SELECT StandardID FROM Standards WHERE StandardNumber = 'ISO 81346');

INSERT INTO ClassificationCodes (StandardID, Code, Name, Description)
VALUES (@stdId, '-XX', 'Your Equipment', 'Description');
```

---

## ?? RDS Statistics (After Setup)

```
Standards:        1 (ISO 81346)
RDS Codes:        50+
Function Codes:   20+
Product Codes:    15+
Location Codes:   10+
IFC Crosswalks:   10+
```

---

## ?? Next Steps

### For BIM Modelers
1. ? Read **RDS_QUICK_REFERENCE.md**
2. ? Use **Translator** to find RDS codes for your elements
3. ? Add RDS classifications in Revit/ArchiCAD
4. ? Export IFC with RDS codes

### For Facility Managers
1. ? Read **RDS_IFC_INTEGRATION_GUIDE.md**
2. ? Import RDS-classified IFC into CAFM
3. ? Use RDS codes as Asset IDs
4. ? Track equipment by function + location

### For Developers
1. ? Use **ClassMap API** to get RDS codes
2. ? Batch process equipment lists
3. ? Automate RDS classification
4. ? Export to IFC programmatically

---

## ?? Integration Points

### IFC Models
- Add RDS as IfcClassificationReference
- Map to IFC entities
- Export from Revit/ArchiCAD/Etc.

### CAFM Systems
- Import RDS codes as Asset IDs
- Use for maintenance scheduling
- Track by location (+) codes

### Other Standards
- Map RDS ? OmniClass
- Map RDS ? Uniclass
- Map RDS ? NS 3451

---

## ?? Support

**Questions?**
- Check **RDS_IFC_INTEGRATION_GUIDE.md**
- See **RDS_QUICK_REFERENCE.md**
- Review ISO 81346 standard

**Issues?**
- Verify setup script ran successfully
- Check Standards table for ISO 81346
- Verify codes imported correctly

---

## ?? Related Documentation

- **AUTHORIZATION_QUICK_START.md** - Set up user roles
- **DATABASE_ADMIN_GUIDE.md** - How to manage codes
- **AUTO_MATCHING_GUIDE.md** - Automated code matching
- **QUICK_START_MATCHING.md** - Classification workflows

---

**RDS support is now live in ClassMap!** ??

**Start using**: Run setup script ? Browse codes ? Translate to IFC ? Export

**Full docs**: RDS_IFC_INTEGRATION_GUIDE.md

Good luck with your IFC models! ??
