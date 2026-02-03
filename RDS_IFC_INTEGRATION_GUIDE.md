# ?? RDS Integration with IFC Models - Complete Guide

## Overview

**RDS (Reference Designation System)** is an international standard (ISO 81346) for identifying and designating components in technical systems. This guide shows you how to use RDS classification in your IFC models using ClassMap.

---

## What is RDS?

RDS provides a **structured way to name and classify MEP equipment** (Mechanical, Electrical, Plumbing) using three aspects:

### The Three RDS Aspects

```
????????????????????????????????????????????????????????????
?  RDS DESIGNATION = Function + Product + Location         ?
????????????????????????????????????????????????????????????

=H      Heating function
-P      Pump product
+01     Ground floor location

Complete RDS code: =H-P+01 (Heating Pump on Ground Floor)
```

#### 1. **Function Aspect (=)** - What it does
```
=A   Air Treatment (HVAC)
=E   Electrical Power
=H   Heating
=L   Lighting
=P   Plumbing
=F   Fire Protection
```

#### 2. **Product Aspect (-)** - What it is
```
-P   Pump
-F   Fan
-V   Valve
-B   Boiler
-AHU Air Handling Unit
-FCU Fan Coil Unit
```

#### 3. **Location Aspect (+)** - Where it is
```
+01   Ground Floor
+02   First Floor
+B01  Basement 1
+RF   Roof
+TR   Technical Room
```

---

## Why Use RDS with IFC?

### Benefits

? **Standardized Naming** - Consistent equipment identification across projects  
? **Multi-Discipline** - Works for HVAC, electrical, plumbing, fire protection  
? **International Standard** - ISO 81346 recognized worldwide  
? **Integration** - Maps cleanly to IFC entities  
? **Flexibility** - Combine aspects for specific designations  

### Example Use Cases

1. **MEP Equipment Naming**: Instead of "Pump_01", use "=H-P+B01" (Heating Pump, Basement 1)
2. **Asset Management**: Track equipment by function, type, and location
3. **Facility Management**: Organize maintenance by RDS codes
4. **BIM Coordination**: Unified naming across all disciplines

---

## Setup RDS in ClassMap

### Step 1: Run the RDS Setup Script (5 minutes)

```sql
-- Open SQL Server Management Studio
-- Connect to your ClassMap database
-- Run: Scripts/AddRDSStandard.sql
```

**What it does:**
- Adds RDS as a standard in ClassMap
- Imports common RDS codes (50+ codes)
- Creates crosswalks between RDS and IFC entities

**Verify:**
```sql
-- Check RDS was added
SELECT * FROM Standards WHERE StandardNumber = 'ISO 81346';

-- Check RDS codes
SELECT Code, Name FROM ClassificationCodes 
WHERE StandardID = (SELECT StandardID FROM Standards WHERE StandardNumber = 'ISO 81346')
ORDER BY Code;
```

### Step 2: Add Project-Specific RDS Codes (Optional)

If you need additional RDS codes:

1. **Navigate to**: Database Admin ? Bulk Import
2. **Download**: RDS Template
3. **Fill in** your project-specific RDS codes
4. **Upload**: Drag & drop the file
5. **Confirm**: Import

---

## Using RDS with IFC Models

### Method 1: Direct Classification in IFC Properties

Add RDS codes to your IFC elements as classification references:

#### In Revit/Archicad/Etc.

**Add RDS code as a Classification:**

1. Select MEP element (e.g., a pump)
2. Add Classification: `ISO 81346`
3. Set Reference: `=H-P` (Heating Pump)
4. Add Location: `+B01` (Basement 1)
5. Export to IFC

**Result in IFC file:**
```ifc
#100=IFCPUMP('guid123',#5,'Heating Pump',$,$,#10,#11,$,$);
#101=IFCCLASSIFICATIONREFERENCE('=H-P+B01',$,'Heating Pump Basement 1',#102);
#102=IFCCLASSIFICATION('ISO 81346','2022','RDS - Reference Designation System',$,$,$);
#103=IFCRELASSOCIATESCLASSIFICATION('guid124',#5,$,$,(#100),#101);
```

### Method 2: Use ClassMap Translator

**Translate IFC entity types to RDS codes:**

1. **Open ClassMap** ? Translator
2. **Source**: IFC 4.3
3. **Code**: `IfcPump`
4. **Translate** ? See RDS equivalents
5. **Result**: `=H-P` (RDS code for pump in heating system)

**Example Mappings:**

| IFC Entity | RDS Code | Description |
|------------|----------|-------------|
| IfcPump | -P | Pump |
| IfcBoiler | -B | Boiler |
| IfcChiller | -C | Chiller |
| IfcFan | -F | Fan |
| IfcValve | -V | Valve |
| IfcAirTerminal | -VAV | VAV Box |
| IfcUnitaryEquipment | -AHU | Air Handling Unit |

### Method 3: Batch Apply RDS Codes

**Apply RDS codes to multiple IFC elements at once:**

#### Using Revit Dynamo
```python
# Pseudo-code for Dynamo script
elements = Select.ByCategory("Mechanical Equipment")
for element in elements:
    if element.Family == "Pump":
        rds_code = "=H-P"  # Get from ClassMap API
        element.SetParameter("RDS Code", rds_code)
```

#### Using Python (IfcOpenShell)
```python
import ifcopenshell
import requests

# Load IFC file
ifc_file = ifcopenshell.open("building.ifc")

# Get ClassMap API token
classmap_api = "https://your-classmap-instance.com/api"
token = "your-jwt-token"

# Get all pumps
pumps = ifc_file.by_type("IfcPump")

for pump in pumps:
    # Get RDS code from ClassMap
    response = requests.get(
        f"{classmap_api}/Translator/translate",
        headers={"Authorization": f"Bearer {token}"},
        params={
            "sourceStandard": "IFC 4.3",
            "sourceCode": "IfcPump",
            "targetStandard": "ISO 81346"
        }
    )
    
    rds_code = response.json()["targetCode"]  # e.g., "-P"
    
    # Add function aspect based on pump type
    if "heating" in pump.Name.lower():
        rds_code = "=H" + rds_code  # Heating pump
    elif "cooling" in pump.Name.lower():
        rds_code = "=C" + rds_code  # Cooling pump
    
    # Add location aspect
    location = pump.ContainedInStructure[0].RelatingStructure.Name
    rds_code += f"+{location}"  # Add floor/location
    
    # Add classification to IFC element
    classification = ifc_file.create_entity("IfcClassification",
        Source="ISO 81346",
        Edition="2022",
        Name="RDS"
    )
    
    classification_ref = ifc_file.create_entity("IfcClassificationReference",
        ReferencedSource=classification,
        Identification=rds_code,
        Name=pump.Name
    )
    
    # Associate with pump
    ifc_file.create_entity("IfcRelAssociatesClassification",
        GlobalId=ifcopenshell.guid.new(),
        RelatedObjects=[pump],
        RelatingClassification=classification_ref
    )

# Save modified IFC
ifc_file.write("building_with_rds.ifc")
```

---

## RDS Code Structure Examples

### Example 1: Heating System Pump in Basement

```
=H-P+B01

=H     Function: Heating system
-P     Product: Pump
+B01   Location: Basement level 1

Full designation: "Heating Pump in Basement 1"
```

### Example 2: Ventilation Fan on Roof

```
=A-F+RF

=A     Function: Air treatment (ventilation)
-F     Product: Fan
+RF    Location: Roof

Full designation: "Ventilation Fan on Roof"
```

### Example 3: Air Handling Unit, 2nd Floor

```
=A-AHU+02

=A     Function: Air treatment
-AHU   Product: Air Handling Unit
+02    Location: Second floor

Full designation: "AHU on Second Floor"
```

### Example 4: Fire Sprinkler Valve, Technical Room

```
=F-V+TR

=F     Function: Fire protection
-V     Product: Valve
+TR    Location: Technical room

Full designation: "Fire Protection Valve in Technical Room"
```

---

## ClassMap Workflows for RDS

### Workflow 1: Find RDS Code for IFC Element

**Goal**: I have an `IfcBoiler` in my model. What's the RDS code?

1. Open **ClassMap** ? **Translator**
2. **Source Standard**: IFC 4.3
3. **Source Code**: IfcBoiler
4. **Target Standard**: ISO 81346 (RDS)
5. **Translate** ? Result: `-B` (Boiler)
6. Add function: `=H` (if heating) ? `=H-B`
7. Add location: `+B01` ? **Final: `=H-B+B01`**

### Workflow 2: Browse All RDS Codes

**Goal**: See all available RDS codes

1. Open **ClassMap** ? **Classification Browser**
2. **Select Standard**: ISO 81346 (RDS)
3. **Browse** all codes by category:
   - Function codes (=)
   - Product codes (-)
   - Location codes (+)

### Workflow 3: Create Custom RDS Crosswalks

**Goal**: Map my company's equipment types to RDS

1. Open **ClassMap** ? **Database Admin** ? **Relationship Builder**
2. **Source Standard**: Your custom standard
3. **Source Code**: "Heat Recovery Unit"
4. **Target Standard**: ISO 81346 (RDS)
5. **Target Code**: `-AHU` (Air Handling Unit)
6. **Relationship Type**: Equivalent
7. **Save**

### Workflow 4: Bulk Map Equipment List to RDS

**Goal**: I have 100 equipment items to classify

1. **Prepare Excel** with equipment list:
   ```
   EquipmentName     | IfcType        | Function | Location
   Pump HP-01        | IfcPump        | Heating  | Basement
   Fan VF-02         | IfcFan         | Ventilation | Roof
   Boiler HB-01      | IfcBoiler      | Heating  | Plant Room
   ```

2. **Use ClassMap API** or **Translator** to batch convert

3. **Export Results** with RDS codes:
   ```
   EquipmentName     | RDS Code
   Pump HP-01        | =H-P+B01
   Fan VF-02         | =A-F+RF
   Boiler HB-01      | =H-B+TR
   ```

4. **Import** RDS codes back into your BIM model

---

## RDS to IFC Entity Mappings

### HVAC Equipment

| RDS Product Code | RDS Name | IFC Entity | IFC Type |
|------------------|----------|------------|----------|
| -AHU | Air Handling Unit | IfcUnitaryEquipment | AIRHANDLER |
| -FCU | Fan Coil Unit | IfcUnitaryEquipment | FANCOILUNIT |
| -VAV | VAV Box | IfcAirTerminalBox | VARIABLEAIRVOLUME |
| -F | Fan | IfcFan | CENTRIFUGALFORWARDCURVED |
| -D | Damper | IfcDamper | VOLUMECONTROL |
| -C | Chiller | IfcChiller | AIRCOOLED |
| -B | Boiler | IfcBoiler | STEAM |
| -R | Radiator | IfcSpaceHeater | RADIATOR |

### Piping Equipment

| RDS Product Code | RDS Name | IFC Entity | IFC Type |
|------------------|----------|------------|----------|
| -P | Pump | IfcPump | CIRCULATOR |
| -V | Valve | IfcValve | ISOLATING |
| -T | Tank | IfcTank | EXPANSION |
| -HE | Heat Exchanger | IfcHeatExchanger | PLATE |

### Electrical Equipment

| RDS Product Code | RDS Name | IFC Entity | IFC Type |
|------------------|----------|------------|----------|
| -SW | Switch | IfcSwitchingDevice | TOGGLESWITCH |
| -LF | Light Fixture | IfcLightFixture | POINTSOURCE |
| -TR | Transformer | IfcTransformer | VOLTAGE |
| -DB | Distribution Board | IfcElectricDistributionBoard | CONSUMERUNIT |

---

## Advanced: RDS Hierarchies

RDS supports hierarchical designations for complex systems:

### Example: Complete HVAC System

```
=A          Air treatment system
=A-AHU      Air handling unit (main)
=A-AHU-F    Supply fan in AHU
=A-AHU-FC   Filter section in AHU
=A-AHU-HC   Heating coil in AHU
=A-AHU-CC   Cooling coil in AHU
```

### Example: Location Hierarchy

```
+01         Ground floor
+01-100     Room 100 on ground floor
+01-100-TR  Technical room in room 100
```

---

## Exporting RDS-Classified IFC Models

### Export from Revit with RDS

1. **Add RDS codes** to elements (via ClassMap or Dynamo)
2. **Set up IFC Export**:
   - Classification System: ISO 81346
   - Export Base Quantities: Yes
   - Export Property Sets: Yes
3. **Export IFC** ? RDS codes included in classification references

### Validate RDS in IFC File

Use IFC viewer to check:
- **IfcClassification** exists with Source="ISO 81346"
- **IfcClassificationReference** contains RDS codes
- **IfcRelAssociatesClassification** links elements to RDS

---

## Best Practices

### ? DO:

1. **Use Complete Codes** - Combine function + product + location: `=H-P+01`
2. **Standardize Locations** - Create consistent location codes for your project
3. **Document Mappings** - Keep track of your RDS to IFC mappings in ClassMap
4. **Use Hierarchy** - Break down complex systems into components
5. **Validate** - Use ClassMap translator to verify RDS codes are correct

### ? DON'T:

1. **Mix Standards** - Don't combine RDS with other classification systems in the same property
2. **Invent Codes** - Stick to ISO 81346 standard codes or document custom codes
3. **Omit Aspects** - At minimum, include product code (-X)
4. **Duplicate Names** - Use RDS for unique identification, not just description

---

## Common RDS Codes Quick Reference

### Function Codes (=)

```
=A   Air Treatment          =M   Mechanical Services
=B   Building Control       =N   Security
=C   Cooling                =P   Plumbing
=D   Water Distribution     =R   Drainage
=E   Electrical Power       =S   Sanitation
=F   Fire Protection        =T   Telecommunications
=G   Gas Distribution       =V   Vertical Transport
=H   Heating                =W   Water Supply
=J   Communication          =X   Central Systems
=K   Compressed Air
=L   Lighting
```

### Product Codes (-)

```
-AHU  Air Handling Unit     -P    Pump
-B    Boiler                -R    Radiator
-C    Chiller               -S    Sensor
-D    Damper                -T    Tank
-E    Exchanger             -V    Valve
-F    Fan                   -VAV  VAV Box
-FCU  Fan Coil Unit         -VFD  Variable Frequency Drive
-M    Motor
```

### Location Codes (+)

```
+B01  Basement 1            +03   Third Floor
+B02  Basement 2            +04   Fourth Floor
+01   Ground Floor          +RF   Roof
+02   First Floor           +TR   Technical Room
```

---

## Integration with Other Systems

### COBie (Construction Operations Building Information Exchange)

RDS codes can be exported to COBie for facility management:

**COBie Component sheet:**
- Name: Use RDS code as component name
- Space: Location aspect (+)
- Type: Product aspect (-)
- Category: Function aspect (=)

### CAFM (Computer-Aided Facility Management)

Import RDS-classified IFC models into CAFM systems:
- **Maximo**: Use RDS codes as Asset IDs
- **Archibus**: Map RDS to equipment hierarchy
- **FM:Systems**: Import RDS designations as equipment tags

---

## Troubleshooting

### Problem: RDS codes not showing in IFC viewer

**Solution:**
- Check IFC export settings include classifications
- Verify IfcClassification and IfcClassificationReference entities exist
- Use IFC text editor to inspect file

### Problem: Wrong RDS code for equipment type

**Solution:**
- Use ClassMap Translator to find correct mapping
- Check if equipment has specific IFC type (e.g., IfcPumpType)
- Create custom crosswalk in ClassMap if needed

### Problem: Location codes don't match building structure

**Solution:**
- Define project-specific location codes in ClassMap
- Add custom location codes to RDS standard
- Document location code scheme in project BIM Execution Plan

---

## Resources

### Documentation
- **ISO 81346** - Full RDS standard documentation
- **ClassMap Database Admin Guide** - How to add/modify RDS codes
- **IFC Documentation** - IfcClassification schema

### Templates
- **RDS Bulk Import Template** - Available in ClassMap ? Database Admin
- **IFC Classification Template** - For adding RDS to existing IFC files

### Sample Files
- **building_with_rds.ifc** - Example IFC file with RDS classification
- **rds_codes_complete.xlsx** - Complete RDS code library

---

## Next Steps

1. ? **Run Setup Script** - `Scripts/AddRDSStandard.sql`
2. ? **Add Custom Codes** - Use Database Admin to import project-specific RDS codes
3. ? **Create Crosswalks** - Map your equipment types to RDS in Relationship Builder
4. ? **Test Translation** - Use Translator to convert between IFC and RDS
5. ? **Apply to Model** - Add RDS codes to your IFC elements
6. ? **Export & Validate** - Export IFC with RDS and verify in viewer

---

**RDS classification is now fully integrated with ClassMap!** ??

Use the **Translator**, **Browser**, and **Database Admin** tools to work with RDS codes in your IFC models.

**Questions?** Check the ClassMap documentation or ISO 81346 standard.
