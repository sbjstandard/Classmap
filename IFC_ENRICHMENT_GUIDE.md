# ?? IFC File Enrichment - Complete Guide

## Overview

The **IFC Enrichment** feature allows you to automatically add classification codes to your IFC models using ClassMap's crosswalk database. Upload an IFC file, choose a classification standard (RDS, OmniClass, Uniclass, etc.), and download an enriched IFC file with all entities properly classified.

---

## What is IFC Enrichment?

IFC Enrichment takes an existing IFC file and:

1. **Analyzes** all building elements (pumps, boilers, walls, etc.)
2. **Maps** IFC entities to classification codes using your crosswalks
3. **Adds** `IfcClassificationReference` to each element
4. **Exports** enriched IFC file ready for use

### Before Enrichment
```ifc
#100=IFCPUMP('guid',#5,'Heating Pump HP-01',$,$,#10,#11,$,$);
```

### After Enrichment
```ifc
#100=IFCPUMP('guid',#5,'Heating Pump HP-01',$,$,#10,#11,$,$);
#500=IFCCLASSIFICATION('ISO 81346','2022',$,'RDS',$,$,$);
#501=IFCCLASSIFICATIONREFERENCE($,'=H-P','Heating Pump',#500,$,$);
#502=IFCRELASSOCIATESCLASSIFICATION('guid',#5,$,$,(#100),#501);
```

---

## How It Works

### The Process

```
1. UPLOAD IFC FILE
   ?
2. ANALYZE ENTITIES
   - Extract all IfcPump, IfcBoiler, etc.
   - Count entities by type
   - Check existing classifications
   ?
3. SELECT STANDARD
   - Choose target classification (RDS, OmniClass, etc.)
   - Preview available mappings
   ?
4. MAP ENTITIES
   - Use ClassMap crosswalks
   - Match IFC entities to classification codes
   ?
5. ENRICH IFC
   - Add IfcClassification
   - Add IfcClassificationReference for each entity
   - Add IfcRelAssociatesClassification relationships
   ?
6. DOWNLOAD ENRICHED IFC
   - Original_RDS_enriched.ifc
   - Ready to use in BIM software
```

---

## Step-by-Step Usage

### Step 1: Upload IFC File

**In ClassMap:**
1. Navigate to **IFC Enrichment** in sidebar
2. Click upload area or drag & drop IFC file
3. Wait for analysis to complete

**Supported:**
- ? IFC 2x3
- ? IFC 4
- ? IFC 4.3
- ? Any .ifc file

### Step 2: Review Analysis

**ClassMap shows:**
- Total entities found (e.g., 150 elements)
- Breakdown by type:
  - 25 × IfcPump
  - 10 × IfcBoiler
  - 15 × IfcValve
  - 50 × IfcWall
  - etc.
- Entities already classified: 10
- Entities without classification: 140

**Example Output:**
```
Analysis Results:
? Total Entities: 150
? Already Classified: 10 (6.7%)
? Ready to Enrich: 140 (93.3%)

Entity Types:
• IfcPump: 25
• IfcBoiler: 10
• IfcValve: 15
• IfcFan: 8
• IfcUnitaryEquipment: 5
• IfcWall: 50
• IfcDoor: 20
• IfcWindow: 17
```

### Step 3: Choose Classification Standard

**Select from available standards:**

| Standard | Mappings Available | Best For |
|----------|-------------------|----------|
| **ISO 81346 (RDS)** | 50+ | MEP equipment, building services |
| **OmniClass** | 30+ | General construction, comprehensive |
| **Uniclass 2015** | 25+ | UK projects, BIM Level 2 |
| **NS 3451** | 20+ | Norwegian projects |
| **IFC Predefined Types** | 100+ | Generic IFC classification |

**Preview Mappings:**
```
Selected: ISO 81346 (RDS)

Available Mappings:
IfcPump ? -P (Pump)
IfcBoiler ? -B (Boiler)
IfcChiller ? -C (Chiller)
IfcFan ? -F (Fan)
IfcValve ? -V (Valve)
...

Total: 25 IFC entities can be classified
```

**Options:**
- ? **Overwrite existing classifications** - Replace existing codes
- ? **Keep existing** (default) - Only add to unclassified elements

### Step 4: Enrich & Download

**Click "Enrich IFC File"**

**Progress:**
```
Enriching IFC file...
? Analyzing entities (150 found)
? Mapping to RDS codes (25 mapped)
? Adding classifications...
  • IfcPump ? =H-P (25 added)
  • IfcBoiler ? =H-B (10 added)
  • IfcValve ? =H-V (15 added)
? Generating enriched IFC file
```

**Results:**
```
Enrichment Complete! ?

Enriched:     50 entities
Skipped:      10 (already had classification)
Unmapped:     90 entities (no crosswalk available)

Download: building_RDS_enriched.ifc (2.5 MB)
```

**Click "Download"** to get enriched IFC file

---

## Use Cases

### 1. MEP Equipment Classification with RDS

**Scenario:** You have a building with HVAC equipment but no classification codes.

**Steps:**
1. Upload IFC file (mechanical_model.ifc)
2. Analyze ? 50 MEP elements found
3. Select **ISO 81346 (RDS)**
4. Enrich ? Download

**Result:**
- All pumps get `-P` code
- All boilers get `-B` code
- All fans get `-F` code
- Can now sort/filter equipment by RDS code

### 2. BIM Level 2 Compliance (UK)

**Scenario:** UK project requires Uniclass 2015 classification.

**Steps:**
1. Upload architectural model
2. Select **Uniclass 2015**
3. Enrich walls, doors, windows
4. Download for COBie export

**Result:**
- All elements properly classified
- Ready for BIM Level 2 deliverables
- COBie export includes classifications

### 3. Facility Management Preparation

**Scenario:** Prepare IFC for import into CAFM system.

**Steps:**
1. Upload combined model (arch + MEP)
2. Select **OmniClass**
3. Enrich all elements
4. Download for CAFM import

**Result:**
- CAFM can organize equipment by class
- Asset tracking uses classification codes
- Maintenance scheduling by equipment type

### 4. Batch Processing Multiple Files

**Scenario:** 20 IFC files from different disciplines need classification.

**Workflow:**
```
For each IFC file:
1. Upload to ClassMap
2. Select same standard (e.g., RDS)
3. Enrich
4. Download
5. Combine in federated model
```

**Result:**
- Consistent classification across all files
- Ready for coordination

---

## Supported IFC Entities

### MEP Equipment (Most Common)

| IFC Entity | Typical Classification |
|------------|----------------------|
| IfcPump | RDS: -P, OmniClass: 23-31 11 11 |
| IfcBoiler | RDS: -B, OmniClass: 23-57 11 |
| IfcChiller | RDS: -C, OmniClass: 23-57 13 |
| IfcFan | RDS: -F, OmniClass: 23-37 13 |
| IfcValve | RDS: -V, OmniClass: 23-31 13 |
| IfcDamper | RDS: -D, OmniClass: 23-37 19 |
| IfcUnitaryEquipment | RDS: -AHU, OmniClass: 23-57 21 |
| IfcAirTerminalBox | RDS: -VAV, OmniClass: 23-37 23 |

### Architectural Elements

| IFC Entity | Typical Classification |
|------------|----------------------|
| IfcWall | OmniClass: 21-03 00 00, Uniclass: Ss_25_10 |
| IfcDoor | OmniClass: 23-17 00 00, Uniclass: Ss_25_30_20 |
| IfcWindow | OmniClass: 23-19 00 00, Uniclass: Ss_25_30_50 |
| IfcSlab | OmniClass: 21-04 00 00, Uniclass: Ss_25_20 |
| IfcBeam | OmniClass: 21-05 00 00, Uniclass: Ss_25_05_06 |
| IfcColumn | OmniClass: 21-06 00 00, Uniclass: Ss_25_05_12 |

### Electrical Equipment

| IFC Entity | Typical Classification |
|------------|----------------------|
| IfcElectricDistributionBoard | RDS: -DB, OmniClass: 23-33 11 |
| IfcLightFixture | RDS: -LF, OmniClass: 23-35 31 |
| IfcSwitchingDevice | RDS: -SW, OmniClass: 23-35 35 |
| IfcTransformer | RDS: -TR, OmniClass: 23-31 31 |

---

## Advanced Features

### 1. Mapping Preview

Before enriching, see exactly what will be added:

```
Mapping Preview for ISO 81346 (RDS):

? IfcPump (25 found) ? -P (Pump)
? IfcBoiler (10 found) ? -B (Boiler)
? IfcValve (15 found) ? -V (Valve)
? IfcDuctSegment (50 found) ? No mapping available
? IfcWall (100 found) ? No mapping available

Can Enrich: 50 entities
Cannot Map: 150 entities
```

### 2. Unmapped Entities Report

After enrichment, see what couldn't be mapped:

```
Unmapped Entities:

IfcDuctSegment (50×) - No crosswalk to RDS
IfcPipeSegment (40×) - No crosswalk to RDS
IfcWall (100×) - No crosswalk to RDS

Suggestion:
• Add crosswalks in Database Admin ? Relationship Builder
• Or choose a different standard (e.g., OmniClass)
```

### 3. Overwrite Mode

**Default (Keep Existing):**
- Only add classifications to unclassified elements
- Existing classifications are preserved

**Overwrite Mode:**
- Replace ALL classifications with new standard
- Useful for migrating from one standard to another

**Example:**
```
Before: IfcPump with OmniClass 23-31 11 11
After:  IfcPump with RDS -P (OmniClass removed)
```

---

## Technical Details

### IFC Classification Structure

ClassMap adds three main IFC entities:

#### 1. IfcClassification
```ifc
#500=IFCCLASSIFICATION(
  'ISO 81346',           -- Source (Standard Number)
  '2022',                -- Edition (Version)
  IFCDATE('2022-01-01'), -- Edition Date
  'RDS',                 -- Name
  $,                     -- Description (optional)
  $,                     -- Location (optional)
  $                      -- ReferenceTokens (optional)
);
```

#### 2. IfcClassificationReference
```ifc
#501=IFCCLASSIFICATIONREFERENCE(
  $,                    -- Location (optional)
  '=H-P',              -- Identification (the code!)
  'Heating Pump',      -- Name
  #500,                -- ReferencedSource (IfcClassification)
  $,                   -- Description (optional)
  $                    -- Sort (optional)
);
```

#### 3. IfcRelAssociatesClassification
```ifc
#502=IFCRELASSOCIATESCLASSIFICATION(
  'guid-here',         -- GlobalId
  #5,                  -- OwnerHistory
  $,                   -- Name (optional)
  $,                   -- Description (optional)
  (#100),              -- RelatedObjects (the IfcPump)
  #501                 -- RelatingClassification (IfcClassificationReference)
);
```

### File Size Impact

**Typical Size Increase:**
- Small model (50 elements): +5-10 KB
- Medium model (500 elements): +50-100 KB
- Large model (5000 elements): +500 KB - 1 MB

**Minimal impact** because classification data is lightweight text.

---

## Workflow Integration

### With BIM Authoring Tools

#### Revit
1. Export IFC from Revit
2. Enrich in ClassMap
3. Import enriched IFC back to Revit
4. Classifications appear in element properties

#### ArchiCAD
1. Export IFC from ArchiCAD
2. Enrich in ClassMap
3. Open enriched IFC in ArchiCAD
4. Classifications visible in classifications manager

### With COBie Export

1. Enrich IFC with classifications
2. Export COBie from enriched IFC
3. Classification codes populate COBie Component.Category
4. Facility managers can filter by classification

### With CAFM Systems

1. Enrich IFC before import
2. CAFM reads classifications
3. Equipment organized by classification code
4. Maintenance workflows use classifications

---

## Best Practices

### ? DO:

1. **Analyze First** - Always review analysis before enriching
2. **Preview Mappings** - Check what will be added
3. **Start with One Standard** - Don't mix RDS and OmniClass in same file
4. **Keep Original** - Save original IFC before enriching
5. **Verify in Viewer** - Open enriched IFC in viewer to confirm
6. **Document Standard** - Note which standard you used

### ? DON'T:

1. **Mix Standards** - Don't add both RDS and OmniClass to same elements
2. **Overwrite Blindly** - Check what exists before overwriting
3. **Ignore Unmapped** - Review unmapped entities, may need crosswalks
4. **Skip Validation** - Always validate enriched IFC opens correctly
5. **Forget Backups** - Keep original IFC file safe

---

## Troubleshooting

### Problem: "No mappings available for any entities"

**Cause:** No crosswalks exist between IFC and chosen standard

**Solution:**
1. Check Database Admin ? Relationship Builder
2. Add crosswalks: IFC entities ? Your standard
3. Or choose different standard (one with existing mappings)

### Problem: "Most entities unmapped"

**Cause:** Selected standard doesn't cover all entity types

**Solution:**
- **For MEP**: Use RDS (best for equipment)
- **For Architecture**: Use OmniClass or Uniclass
- **For Everything**: Create custom crosswalks

### Problem: "Enriched IFC won't open"

**Cause:** IFC file may be corrupted or invalid

**Solution:**
1. Validate original IFC first
2. Check IFC viewer console for errors
3. Try different IFC export settings
4. Contact support with error message

### Problem: "Classifications don't show in Revit"

**Cause:** Revit may not read all classification systems

**Solution:**
1. Check Revit IFC import settings
2. Enable "Import Classifications"
3. Or use IFC viewer to verify codes exist

---

## API Usage (Advanced)

For developers wanting to automate:

### Analyze IFC File
```http
POST /api/IfcEnrichment/analyze
Content-Type: multipart/form-data

file: building.ifc
```

**Response:**
```json
{
  "analysis": {
    "totalEntities": 150,
    "entitiesWithClassification": 10,
    "entitiesWithoutClassification": 140,
    "entityCounts": {
      "IfcPump": 25,
      "IfcBoiler": 10,
      "IfcValve": 15
    }
  },
  "availableStandards": [
    {
      "standardID": 1,
      "standardNumber": "ISO 81346",
      "name": "RDS"
    }
  ]
}
```

### Enrich IFC File
```http
POST /api/IfcEnrichment/enrich/download
Content-Type: multipart/form-data

file: building.ifc
targetStandardId: 1
overwriteExisting: false
```

**Response:** Enriched IFC file download

---

## Examples

### Example 1: Small MEP Model

**Input:**
- File: mechanical_small.ifc
- Size: 500 KB
- Entities: 50 (pumps, boilers, valves)

**Process:**
1. Upload ? Analysis shows 50 MEP elements
2. Select RDS
3. Preview: All 50 can be mapped
4. Enrich

**Output:**
- File: mechanical_small_RDS_enriched.ifc
- Size: 505 KB (+1%)
- All 50 elements now have RDS codes

### Example 2: Large Architectural Model

**Input:**
- File: architecture_full.ifc
- Size: 10 MB
- Entities: 5000 (walls, doors, windows, etc.)

**Process:**
1. Upload ? Analysis shows 5000 elements
2. Select OmniClass
3. Preview: 1200 can be mapped
4. Enrich

**Output:**
- File: architecture_full_OmniClass_enriched.ifc
- Size: 10.5 MB (+5%)
- 1200 elements classified
- 3800 unmapped (need crosswalks)

---

## Next Steps

After enriching your IFC file:

1. **Validate** - Open in IFC viewer to confirm classifications
2. **Import** - Bring enriched IFC into your BIM tool
3. **Export COBie** - Create COBie deliverable with classifications
4. **CAFM Import** - Load into facility management system
5. **Create More Crosswalks** - Add mappings for unmapped entities

---

## Related Documentation

- **RDS_IFC_INTEGRATION_GUIDE.md** - Using RDS with IFC
- **DATABASE_ADMIN_GUIDE.md** - Creating crosswalks
- **AUTO_MATCHING_GUIDE.md** - Automated code matching

---

**IFC Enrichment makes your models classification-ready in minutes!** ??

**Start:** Upload IFC ? Select Standard ? Enrich ? Download

**Questions?** Check API documentation or contact support.
