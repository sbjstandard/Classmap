# ??? IFC Viewer - Quick Reference

## Access

```
Direct:      /ifc-viewer.html
From App:    IFC Enrichment ? "Open IFC Viewer"
With File:   Upload IFC ? "View in 3D"
```

---

## Controls

| Action | Control |
|--------|---------|
| **Rotate** | Left click + drag |
| **Pan** | Right click + drag |
| **Zoom** | Scroll wheel |
| **Select** | Double click |
| **Fit View** | Click button |
| **Wireframe** | Click button |
| **Grid** | Click button |

---

## Buttons

```
?? Load IFC File    - Browse for IFC
?? Fit to View      - Auto-frame model
?? Toggle Wireframe - Solid ? Lines
?  Toggle Grid      - Show/hide grid
?  Back to ClassMap - Return to app
```

---

## Loading Files

### Method 1: Direct Upload
```
1. Click "Load IFC File"
2. Select .ifc file
3. Wait for loading
4. Navigate model
```

### Method 2: Drag & Drop
```
1. Open viewer
2. Drag .ifc file from desktop
3. Drop into viewer window
4. Model loads automatically
```

### Method 3: From ClassMap
```
1. ClassMap ? IFC Enrichment
2. Upload IFC
3. Click "View in 3D"
4. Viewer opens with file loaded
```

---

## Inspecting Elements

```
1. Double-click element
2. Property panel appears
3. View:
   - Type (IfcPump, etc.)
   - GUID
   - Name
   - Description
   - Classifications ?/?
```

---

## Quick Tips

? Use **Chrome** for best performance  
? Click **Fit to View** if model disappears  
? **Double-click** to see properties  
? Try **wireframe mode** for complex models  
? Files **<50 MB** load fastest  

? Viewer is **read-only** (no editing)  
? Large files **>200 MB** may be slow  
? Cannot measure or annotate  

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Nothing loads | Check file is .ifc, use Chrome |
| Black screen | Click "Fit to View" |
| No properties | Double-click element, not background |
| Slow performance | Use smaller file, try wireframe |
| Crashes | File too large (>200 MB) |

---

## Workflow Examples

### Preview Before Enrichment
```
Upload ? View in 3D ? Check ? Close viewer
? Enrich in ClassMap ? Done
```
*Time: 1 minute*

### Verify Classifications
```
Enrich IFC ? Download ? Open viewer ?
Double-click elements ? See classification badges
```
*Time: 2 minutes*

### Quality Check
```
Load IFC ? Navigate all floors ? Select samples ?
Check properties ? Report issues
```
*Time: 5-10 minutes*

---

## Supported Files

- ? IFC 2x3
- ? IFC 4
- ? IFC 4.3
- ? <200 MB (best <50 MB)
- ? All IFC entities

---

## What You Can Do

**Viewing:**
- Rotate, pan, zoom
- Wireframe toggle
- Grid display
- Fit to view

**Inspection:**
- Select elements
- View properties
- Check classifications
- View IFC type/GUID

**Loading:**
- Browse files
- Drag & drop
- Pass from ClassMap
- All IFC versions

---

## What You Cannot Do

**Editing:**
- Cannot modify geometry
- Cannot change properties
- Cannot add annotations

**Analysis:**
- No measurements
- No clash detection
- No quantity takeoff

**Export:**
- View only
- Cannot export other formats

*Use desktop BIM software for these features*

---

## Keyboard (Future)

*Coming soon:*
- `F` - Fit to view
- `W` - Wireframe
- `G` - Grid
- `ESC` - Deselect

---

## Performance

| File Size | Load Time | Performance |
|-----------|-----------|-------------|
| <5 MB | Instant | Excellent |
| 5-50 MB | 1-5 sec | Good |
| 50-200 MB | 5-20 sec | OK |
| >200 MB | Very slow | Poor |

---

## URLs

```
Viewer:  https://yourapp/ifc-viewer.html
Docs:    IFC_VIEWER_GUIDE.md
Summary: IFC_VIEWER_SUMMARY.md
IFC.js:  https://ifcjs.github.io/info/
```

---

## Integration

**With IFC Enrichment:**
1. Upload IFC
2. View in 3D (preview)
3. Enrich with classifications
4. Download enriched
5. View again (verify)

**With Classification Browser:**
1. Browse codes
2. Understand structure
3. Apply mentally to IFC
4. Enrich accordingly

**With Code Mapper:**
1. Find equivalent codes
2. Map IFC entities
3. Enrich with correct codes
4. Verify in viewer

---

## Common Questions

**Q: Can I edit?**  
A: No, read-only viewer

**Q: File size limit?**  
A: <200 MB recommended

**Q: Works offline?**  
A: Partially (needs internet for first load)

**Q: Mobile support?**  
A: Desktop/tablet best

**Q: Which browser?**  
A: Chrome recommended

---

## Getting Started

```bash
# 1. Open viewer
Navigate to /ifc-viewer.html

# 2. Load file
Click "Load IFC File" or drag & drop

# 3. Navigate
Left drag = rotate
Right drag = pan
Scroll = zoom

# 4. Inspect
Double-click element ? See properties

# Done! ??
```

---

## Example Session

```
00:00 - Open /ifc-viewer.html
00:05 - Drag building.ifc into window
00:10 - Model loads
00:15 - Click "Fit to View"
00:20 - Rotate to see building
00:30 - Double-click wall ? See properties
00:35 - Double-click pump ? See "IfcPump"
00:40 - Check classification badge ?
00:45 - Close viewer
```

**Total time: 45 seconds** ?

---

**IFC Viewer = Quick 3D visualization in your browser!**

**Try now**: `/ifc-viewer.html` ???
