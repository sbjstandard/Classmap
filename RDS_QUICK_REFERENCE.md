# ?? RDS Quick Reference for IFC Models

## RDS = Function + Product + Location

```
Example: =H-P+B01

=H    ? Heating (Function)
-P    ? Pump (Product)
+B01  ? Basement 1 (Location)

Result: "Heating Pump in Basement 1"
```

---

## Function Codes (= prefix)

| Code | System | Example Equipment |
|------|--------|-------------------|
| **=A** | Air Treatment | AHU, VAV, FCU, fans, ducts |
| **=C** | Cooling | Chillers, cooling towers |
| **=E** | Electrical | Panels, transformers, switches |
| **=F** | Fire Protection | Sprinklers, fire pumps, alarms |
| **=H** | Heating | Boilers, radiators, heating pumps |
| **=L** | Lighting | Light fixtures, controls |
| **=P** | Plumbing | Sinks, toilets, water heaters |
| **=R** | Drainage | Waste pipes, sump pumps |
| **=V** | Vertical Transport | Elevators, escalators |

---

## Product Codes (- prefix)

| Code | Equipment | IFC Entity |
|------|-----------|------------|
| **-AHU** | Air Handling Unit | IfcUnitaryEquipment |
| **-B** | Boiler | IfcBoiler |
| **-C** | Chiller | IfcChiller |
| **-D** | Damper | IfcDamper |
| **-F** | Fan | IfcFan |
| **-FCU** | Fan Coil Unit | IfcUnitaryEquipment |
| **-P** | Pump | IfcPump |
| **-R** | Radiator | IfcSpaceHeater |
| **-T** | Tank | IfcTank |
| **-V** | Valve | IfcValve |
| **-VAV** | VAV Box | IfcAirTerminalBox |

---

## Location Codes (+ prefix)

| Code | Location |
|------|----------|
| **+B01** | Basement 1 |
| **+01** | Ground Floor |
| **+02** | First Floor |
| **+03** | Second Floor |
| **+RF** | Roof |
| **+TR** | Technical Room |
| **+PR** | Plant Room |
| **+ER** | Electrical Room |

---

## Common Complete RDS Codes

### HVAC

```
=A-AHU+RF        Air Handling Unit on Roof
=A-FCU+02        Fan Coil Unit on First Floor
=A-VAV+03        VAV Box on Second Floor
=H-B+B01         Heating Boiler in Basement
=H-P+PR          Heating Pump in Plant Room
=C-CH+RF         Chiller on Roof
=A-F+B01         Ventilation Fan in Basement
```

### Plumbing

```
=P-V+01          Plumbing Valve on Ground Floor
=D-P+B01         Drainage Pump in Basement
=W-T+RF          Water Tank on Roof
=P-WH+TR         Water Heater in Technical Room
```

### Electrical

```
=E-DB+01         Distribution Board on Ground Floor
=E-TR+B01        Transformer in Basement
=L-LF+02         Light Fixture on First Floor
=E-SW+01         Switch on Ground Floor
```

### Fire Protection

```
=F-V+TR          Fire Sprinkler Valve in Technical Room
=F-P+B01         Fire Pump in Basement
=F-AL+01         Fire Alarm on Ground Floor
```

---

## How to Use in ClassMap

### 1. Find RDS Code for IFC Element

**Translator Tool:**
1. Source: IFC 4.3
2. Code: IfcPump
3. Target: ISO 81346 (RDS)
4. Result: `-P` (Pump)
5. Add function: `=H` ? `=H-P`
6. Add location: `+B01` ? `=H-P+B01`

### 2. Browse All RDS Codes

**Classification Browser:**
1. Select Standard: ISO 81346 (RDS)
2. Browse by type:
   - Functions (=)
   - Products (-)
   - Locations (+)

### 3. Map Custom Equipment

**Database Admin ? Relationship Builder:**
1. Source: Your equipment type
2. Target: RDS code
3. Save crosswalk

---

## Adding RDS to IFC in BIM Software

### Revit

```
1. Select element (e.g., pump)
2. Type Properties ? Identity Data
3. Add Classification:
   - System: ISO 81346
   - Code: =H-P+B01
4. Export to IFC
```

### ArchiCAD

```
1. Select element
2. Classifications ? Add
3. System: ISO 81346
4. Code: =H-P+B01
5. Save to IFC
```

### Using Dynamo (Revit)

```python
# Get elements
elements = IN[0]

# Get RDS codes from ClassMap API
# (pseudo-code)
for elem in elements:
    ifc_type = elem.Category.Name
    rds_code = GetRDSFromClassMap(ifc_type)
    elem.LookupParameter("RDS Code").Set(rds_code)
```

---

## RDS Code Patterns

### Pattern 1: Simple Product
```
-P              Just the pump (product only)
```

### Pattern 2: Product with Function
```
=H-P            Heating pump (function + product)
```

### Pattern 3: Complete Designation
```
=H-P+B01        Heating pump in basement (function + product + location)
```

### Pattern 4: Hierarchical (Component of System)
```
=A-AHU          Air handling unit
=A-AHU-F        Supply fan in AHU
=A-AHU-HC       Heating coil in AHU
```

---

## Setup in ClassMap (5 Minutes)

### Step 1: Run SQL Script
```sql
-- Open SQL Server Management Studio
-- Run: Scripts/AddRDSStandard.sql
```

### Step 2: Verify
```sql
SELECT * FROM Standards WHERE StandardNumber = 'ISO 81346';
SELECT Code, Name FROM ClassificationCodes 
WHERE StandardID = (SELECT StandardID FROM Standards WHERE StandardNumber = 'ISO 81346');
```

### Step 3: Use
- Browse codes in Classification Browser
- Translate IFC to RDS in Translator
- Export for use in BIM

---

## Best Practices

? **Use Complete Codes** - Include function + product + location  
? **Be Consistent** - Same location codes across project  
? **Document** - Keep track of custom codes  
? **Hierarchical** - Break complex systems into components  

? **Don't Mix** - Keep RDS separate from other classifications  
? **Don't Invent** - Use standard codes or document custom ones  
? **Don't Skip** - At minimum include product code  

---

## Example IFC Output

```ifc
#100=IFCPUMP('guid',#5,'Heating Pump HP-01',$,$,#10,#11,$,$);
#101=IFCCLASSIFICATIONREFERENCE('=H-P+B01',$,'Heating Pump Basement 1',#102);
#102=IFCCLASSIFICATION('ISO 81346','2022','RDS',$,$,$);
#103=IFCRELASSOCIATESCLASSIFICATION('guid',#5,$,$,(#100),#101);
```

---

## Resources

?? **Full Guide**: RDS_IFC_INTEGRATION_GUIDE.md  
?? **Import Template**: Templates/RDS_Import_Template.csv  
?? **Setup Script**: Scripts/AddRDSStandard.sql  

---

**Quick Setup**: Run `AddRDSStandard.sql` ? Use Translator ? Export to IFC

**Questions?** See RDS_IFC_INTEGRATION_GUIDE.md for detailed examples.
