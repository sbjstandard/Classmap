# ?? IFC Enrichment - Quick Reference

## What Is It?

Upload an IFC file ? Automatically add classification codes ? Download enriched IFC

**Time:** 30 seconds per file  
**Effort:** 3 clicks  
**Result:** Fully classified IFC model  

---

## Quick Start

```
1. Upload IFC file
   ?
2. Choose standard (RDS, OmniClass, etc.)
   ?
3. Click "Enrich"
   ?
4. Download enriched IFC
```

**Done!** ??

---

## When to Use

| Scenario | Use IFC Enrichment |
|----------|-------------------|
| MEP model has no classifications | ? YES |
| Need RDS codes on equipment | ? YES |
| Preparing for CAFM import | ? YES |
| UK BIM Level 2 (Uniclass) | ? YES |
| COBie export needs classifications | ? YES |
| Batch processing 20 IFC files | ? YES |
| Manual classification is too slow | ? YES |

---

## Supported Standards

| Standard | Best For | Typical Coverage |
|----------|----------|------------------|
| **ISO 81346 (RDS)** | MEP equipment | 60-80% of MEP |
| **OmniClass** | General construction | 50-70% of all |
| **Uniclass 2015** | UK projects | 40-60% of all |
| **NS 3451** | Norwegian projects | 30-50% of MEP |

*Coverage depends on crosswalks in your database*

---

## Common IFC Entities

### MEP
```
IfcPump ? RDS: -P
IfcBoiler ? RDS: -B
IfcChiller ? RDS: -C
IfcFan ? RDS: -F
IfcValve ? RDS: -V
IfcDamper ? RDS: -D
IfcUnitaryEquipment ? RDS: -AHU
```

### Architecture
```
IfcWall ? OmniClass: 21-03
IfcDoor ? OmniClass: 23-17
IfcWindow ? OmniClass: 23-19
IfcSlab ? OmniClass: 21-04
```

---

## Example: MEP Model

**Before:**
- File: `mechanical.ifc` (2 MB)
- Entities: 100 (pumps, boilers, etc.)
- Classifications: 0

**After:**
- File: `mechanical_RDS_enriched.ifc` (2.1 MB)
- Entities: 100 (same)
- Classifications: 75 added
- Unmapped: 25 (no crosswalk)

**Time:** 30 seconds

---

## Workflow

### Step 1: Upload
```
ClassMap ? IFC Enrichment
Click upload or drag & drop .ifc file
Wait for analysis (~5 sec)
```

### Step 2: Review Analysis
```
Total Entities: 100
IfcPump: 25
IfcBoiler: 10
IfcValve: 15
...
```

### Step 3: Choose Standard
```
Select: ISO 81346 (RDS)

Preview:
? IfcPump ? -P (25)
? IfcBoiler ? -B (10)
? IfcValve ? -V (15)
? No mapping: 50 entities

Can enrich: 50/100
```

### Step 4: Enrich & Download
```
Click "Enrich IFC File"
Wait (~2 sec)
Download: mechanical_RDS_enriched.ifc
```

---

## Options

### Keep Existing (Default)
- Only add to unclassified elements
- Preserves existing classifications

### Overwrite
- Replace ALL classifications
- Use when migrating standards

---

## Results

### Success Message
```
Enrichment Complete! ?

Enriched:  50 entities
Skipped:   0 (already classified)
Unmapped:  50 entities

Download: building_RDS_enriched.ifc
```

### Unmapped Report
```
Unmapped Entities:
• IfcDuctSegment (30×)
• IfcPipeSegment (20×)

Tip: Add crosswalks in Relationship Builder
```

---

## File Size Impact

```
Small (50 entities):     +5-10 KB
Medium (500 entities):   +50-100 KB
Large (5000 entities):   +500 KB - 1 MB

Percentage: +1-10% typical
```

---

## What Gets Added

For each entity:

```ifc
#500=IFCCLASSIFICATION('ISO 81346','2022',$,'RDS',$,$,$);
#501=IFCCLASSIFICATIONREFERENCE($,'=H-P','Heating Pump',#500,$,$);
#502=IFCRELASSOCIATESCLASSIFICATION('guid',#5,$,$,(#100),#501);
```

**3 new lines per entity** (minimal overhead)

---

## Troubleshooting

### "No mappings available"
? Create crosswalks in Relationship Builder

### "Enriched IFC won't open"
? Validate original IFC first

### "Most entities unmapped"
? Choose different standard or add crosswalks

---

## API Quick Reference

### Analyze
```http
POST /api/IfcEnrichment/analyze
Content-Type: multipart/form-data
Body: file=building.ifc
```

### Enrich & Download
```http
POST /api/IfcEnrichment/enrich/download
Content-Type: multipart/form-data
Body: 
  file=building.ifc
  targetStandardId=1
  overwriteExisting=false
```

---

## Best Practices

? Always analyze first  
? Preview mappings before enriching  
? Keep original IFC file  
? Verify in IFC viewer  
? Document which standard used  

? Don't mix standards  
? Don't overwrite blindly  
? Don't ignore unmapped entities  

---

## Integration

### Revit
```
Revit ? Export IFC ? Enrich in ClassMap ? Import enriched IFC
```

### CAFM
```
BIM ? Enrich IFC ? Import to CAFM ? Equipment organized by class
```

### COBie
```
BIM ? Enrich IFC ? Export COBie ? Classifications in Component.Category
```

---

## Requirements

? IFC standard in database  
? Target standard in database (RDS, OmniClass, etc.)  
? Crosswalks exist (IFC ? Target)  

**Setup:** Database Admin ? Relationship Builder

---

## Statistics

**Processing Speed:** <5 seconds for most files  
**Typical Coverage:** 60-80% of MEP elements  
**File Size Increase:** 2-10%  
**Supported IFC Versions:** 2x3, 4, 4.3  
**Supported Entities:** 100+ (any with crosswalks)  

---

## Commands

| Action | Location |
|--------|----------|
| Enrich IFC | ClassMap ? IFC Enrichment |
| Create Crosswalks | Database Admin ? Relationship Builder |
| View Mappings | Database Admin ? Crosswalks |
| Browse Codes | Classification Browser |

---

## Example Use Cases

### 1. MEP Classification
**Time:** 30 sec  
**Input:** Mechanical IFC  
**Output:** All equipment has RDS codes  

### 2. Architectural Model
**Time:** 1 min  
**Input:** Arch IFC (large)  
**Output:** Walls/doors/windows have OmniClass  

### 3. Batch Processing
**Time:** 10 min (20 files)  
**Input:** Multiple discipline IFCs  
**Output:** All enriched with same standard  

---

## Next Steps

1. **Try it:** Upload a sample IFC
2. **Review:** Check analysis results
3. **Enrich:** Download enriched file
4. **Verify:** Open in IFC viewer
5. **Use:** Import to CAFM/COBie

---

## Documentation

?? **IFC_ENRICHMENT_GUIDE.md** - Complete guide  
?? **RDS_IFC_INTEGRATION_GUIDE.md** - RDS workflows  
?? **DATABASE_ADMIN_GUIDE.md** - Creating crosswalks  

---

## Quick Tips

?? Start with RDS for MEP models  
?? Use OmniClass for mixed models  
?? Always preview before enriching  
?? Create crosswalks for unmapped entities  
?? Batch process similar files together  

---

**IFC Enrichment = Automatic Classification in 30 Seconds** ??

**Start:** ClassMap ? IFC Enrichment ? Upload ? Enrich ? Download

**Questions?** See IFC_ENRICHMENT_GUIDE.md
