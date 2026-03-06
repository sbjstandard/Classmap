# ??? IFC Viewer - Complete Guide

## Overview

ClassMap now includes a **3D IFC Viewer** powered by [IFC.js (web-ifc-viewer)](https://ifcjs.github.io/info/), allowing you to visualize and inspect IFC Building Information Models directly in your browser.

---

## Features

### ? 3D Visualization
- **WebGL-based rendering** - Smooth, hardware-accelerated 3D graphics
- **Rotate, pan, zoom** - Full camera controls
- **Wireframe mode** - Toggle between solid and wireframe display
- **Grid display** - Spatial reference grid

### ? Element Selection
- **Double-click to select** - Click any element to see its properties
- **Property inspection** - View IFC properties, GUID, type, name
- **Classification detection** - See if elements are classified

### ? File Loading
- **Drag & drop** - Drop IFC files directly into the viewer
- **File upload** - Click to browse and load IFC files
- **Direct integration** - Load from ClassMap IFC Enrichment workflow

---

## How to Use

### Method 1: Standalone Viewer

**Access the viewer directly:**

1. **Open**: Navigate to `/ifc-viewer.html` in your browser
   - Or click **"Open IFC Viewer"** from IFC Enrichment section

2. **Load IFC File**:
   - Click **"Load IFC File"** button
   - Or drag & drop .ifc file into the viewer

3. **Navigate**:
   - **Left click + drag**: Rotate camera
   - **Right click + drag**: Pan camera
   - **Scroll wheel**: Zoom in/out
   - **Double click**: Select element

4. **View Controls**:
   - **Fit to View**: Zoom to fit entire model
   - **Toggle Wireframe**: Switch between solid/wireframe
   - **Toggle Grid**: Show/hide reference grid

### Method 2: From IFC Enrichment Workflow

**View files before/after enrichment:**

1. Go to **IFC Enrichment** section
2. Upload an IFC file
3. Click **"View in 3D"** button
4. Viewer opens in new tab with file loaded
5. Inspect model before enriching

---

## Controls Reference

### Camera Controls

| Action | Control |
|--------|---------|
| **Rotate** | Left mouse button + drag |
| **Pan** | Right mouse button + drag |
| **Zoom** | Mouse wheel / scroll |
| **Select Element** | Double click on element |

### Toolbar Buttons

#### Load IFC File
- Click to browse for .ifc files
- Loads model into viewer
- Displays loading progress

#### Fit to View
- Automatically frames the entire model
- Useful after loading or navigation

#### Toggle Wireframe
- Switch between solid and wireframe modes
- Wireframe shows geometry structure

#### Toggle Grid
- Show/hide spatial reference grid
- Helps with orientation

---

## Element Selection & Properties

### How to Inspect Elements

1. **Double-click** any element in the model
2. **Properties panel** appears on the right
3. View element information:
   - **Type**: IFC entity type (IfcWall, IfcPump, etc.)
   - **GUID**: Global unique identifier
   - **Name**: Element name
   - **Description**: Additional details
   - **Classifications**: Shows if element is classified

### Example Property Display

```
Element Properties
------------------
Type: IfcPump
GUID: 2O2Fr$t4X7Zf8NOew3FLIr
Name: Heating Pump HP-01
Description: Main heating circulation pump

Classifications: ? Classified
```

---

## Technical Details

### Supported IFC Versions

- ? IFC 2x3
- ? IFC 4
- ? IFC 4.3 (Add1, Add2)

### Supported Features

- ? Geometry rendering
- ? Element selection
- ? Property reading
- ? Classification detection
- ? Spatial structure
- ? Material display
- ?? Advanced features (MEP networks, parametric objects) - partial support

### Browser Requirements

- **Modern browsers** with WebGL support:
  - Chrome 90+
  - Firefox 88+
  - Edge 90+
  - Safari 14+

### Performance

- **Small models** (<5 MB): Instant loading
- **Medium models** (5-50 MB): 1-5 seconds
- **Large models** (50-200 MB): 5-20 seconds
- **Very large models** (>200 MB): May require chunking

---

## Use Cases

### 1. Preview Before Enrichment

**Scenario**: You want to check an IFC file before adding classifications.

**Workflow**:
1. Upload IFC in ClassMap
2. Click "View in 3D"
3. Inspect model structure
4. Verify elements are correct
5. Return to ClassMap
6. Proceed with enrichment

### 2. Verify Classifications

**Scenario**: Check if enriched IFC has classifications applied.

**Workflow**:
1. Enrich IFC file in ClassMap
2. Download enriched file
3. Open in IFC Viewer
4. Double-click elements
5. Check "Classifications" badge

### 3. Quality Control

**Scenario**: Validate BIM model quality.

**Workflow**:
1. Load IFC file
2. Zoom to different areas
3. Select elements
4. Verify properties are correct
5. Check for missing elements

### 4. Client Presentations

**Scenario**: Show 3D model to clients.

**Workflow**:
1. Load IFC file
2. Fit to view
3. Navigate to areas of interest
4. Show different views
5. Demonstrate model features

---

## Comparison with Desktop IFC Viewers

| Feature | ClassMap Viewer | Solibri | Navisworks |
|---------|----------------|---------|------------|
| **Cost** | Free | $$$ | $$$ |
| **Installation** | Browser only | Desktop | Desktop |
| **Load Time** | Fast | Medium | Slow |
| **3D Navigation** | ? | ? | ? |
| **Property View** | Basic | Advanced | Advanced |
| **Classification** | Detection only | Full editing | Viewing |
| **Clash Detection** | ? | ? | ? |
| **BCF Support** | ? | ? | ? |

**ClassMap Viewer is best for:**
- Quick visualization
- Property inspection
- Classification verification
- No-installation browsing

**Use desktop viewers for:**
- Advanced analysis
- Clash detection
- Complex workflows
- Large-scale projects

---

## Troubleshooting

### Viewer doesn't load

**Check**:
- Browser supports WebGL
- JavaScript is enabled
- No browser extensions blocking WebGL
- Console for errors (F12)

**Solution**:
- Try different browser
- Disable ad blockers
- Clear browser cache

### File won't load

**Check**:
- File is valid .ifc format
- File size is reasonable (<200 MB)
- File isn't corrupted

**Solution**:
- Validate IFC file in desktop viewer first
- Try smaller test file
- Check browser console for errors

### Model appears black/empty

**Check**:
- Model has geometry
- Camera is positioned correctly
- Not stuck inside model

**Solution**:
- Click "Fit to View"
- Zoom out
- Try loading different model

### Properties don't show

**Check**:
- Actually double-clicked element (not background)
- Element has IFC properties
- Console for errors

**Solution**:
- Click element again
- Try different element
- Reload page

### Performance is slow

**Check**:
- File size (large files are slower)
- Computer specs (older hardware slower)
- Other browser tabs

**Solution**:
- Close other tabs
- Use wireframe mode
- Try smaller model
- Upgrade browser

---

## Advanced Features

### Loading IFC Programmatically

You can pass IFC files to the viewer using sessionStorage:

```javascript
// From ClassMap or other page
const reader = new FileReader();
reader.onload = (e) => {
    sessionStorage.setItem('ifcFileData', e.target.result);
    sessionStorage.setItem('ifcFileName', file.name);
    window.open('/ifc-viewer.html', '_blank');
};
reader.readAsDataURL(ifcFile);
```

The viewer will automatically load the file on page load.

### Integrating with Your Workflow

```javascript
// Example: Load IFC and check classifications
async function checkIfcClassifications(ifcFile) {
    // Open viewer
    const viewerWindow = window.open('/ifc-viewer.html');
    
    // Pass file
    const reader = new FileReader();
    reader.onload = (e) => {
        sessionStorage.setItem('ifcFileData', e.target.result);
        sessionStorage.setItem('ifcFileName', ifcFile.name);
    };
    reader.readAsDataURL(ifcFile);
}
```

---

## Keyboard Shortcuts (Future)

*Coming soon...*

- `F` - Fit to view
- `W` - Toggle wireframe
- `G` - Toggle grid
- `H` - Toggle help
- `ESC` - Deselect

---

## Limitations

### Current Limitations

?? **Cannot edit** - Viewer is read-only  
?? **No markup** - Cannot add annotations  
?? **No measurements** - No measuring tools  
?? **Basic properties** - Shows core IFC properties only  
?? **No clash detection** - Viewing only  

### Planned Improvements

?? **Measurement tools**  
?? **Section cuts**  
?? **Element filtering**  
?? **Saved viewpoints**  
?? **Screenshot export**  
?? **Property editing**  

---

## Tips & Best Practices

### ? Do:

1. **Test files first** - Load small test files before large ones
2. **Use Fit to View** - Helps orient camera
3. **Toggle wireframe** - Better for complex geometry
4. **Close unused tabs** - Improves performance
5. **Use modern browser** - Chrome/Edge for best performance

### ? Don't:

1. **Load huge files** - >500 MB may crash browser
2. **Expect editing** - Viewer is read-only
3. **Compare to desktop** - Desktop viewers more powerful
4. **Ignore properties** - Double-click to inspect

---

## FAQ

### Q: Can I edit IFC files in the viewer?

**A**: No, the viewer is read-only. Use ClassMap to add classifications, then re-export the IFC.

### Q: What file size limit?

**A**: Recommended <200 MB. Larger files may be slow or fail to load.

### Q: Can I view federated models?

**A**: One IFC file at a time. For federated models, use desktop viewers.

### Q: Does it work offline?

**A**: Partially - once loaded, basic viewing works offline. Initial load requires internet for libraries.

### Q: Can I embed in my website?

**A**: Yes! IFC.js is embeddable. See [IFC.js documentation](https://ifcjs.github.io/info/).

### Q: Is it secure?

**A**: Yes - files are processed client-side in your browser. Nothing uploaded to servers (except when enriching via ClassMap API).

---

## Integration with ClassMap Features

### IFC Enrichment

1. Upload IFC ? Analyze
2. **View in 3D** (check model)
3. Select standard ? Enrich
4. Download enriched IFC
5. **View in 3D** (verify classifications)

### Classification Browser

- Browse RDS/OmniClass codes
- Understand code structure
- Apply to IFC elements mentally
- Enrich IFC accordingly

### Code Mapper

- Find equivalent codes
- Map IFC entities to standards
- Enrich with correct codes
- Verify in viewer

---

## Technical Architecture

### How It Works

```
1. User loads IFC file
   ?
2. web-ifc-viewer parses IFC
   ?
3. Extracts geometry & properties
   ?
4. Renders in WebGL (Three.js)
   ?
5. User interacts (rotate, select)
   ?
6. Properties displayed from IFC data
```

### Libraries Used

- **web-ifc-viewer** - Main viewer library
- **web-ifc** - IFC parser (WebAssembly)
- **Three.js** - 3D rendering
- **WebGL** - GPU-accelerated graphics

---

## Resources

### Documentation
- **IFC.js Official**: https://ifcjs.github.io/info/
- **IFC Specification**: https://www.buildingsmart.org/
- **Three.js Docs**: https://threejs.org/docs/

### Example IFC Files
- **buildingSMART**: https://www.buildingsmart.org/sample-test-files/
- **IFC.js Examples**: https://github.com/IFCjs/web-ifc-viewer/tree/main/examples

---

## Next Steps

1. ? **Try it now** - Load an IFC file!
2. ? **Explore model** - Navigate and select elements
3. ? **Check properties** - Inspect IFC data
4. ? **Enrich IFC** - Use ClassMap to add classifications
5. ? **Verify** - View enriched file to confirm

---

## Summary

**IFC Viewer** adds powerful 3D visualization to ClassMap:

- ?? **Modern WebGL rendering**
- ?? **Element selection & properties**
- ?? **Fast, browser-based**
- ?? **Integrated with enrichment workflow**
- ?? **Works on desktop & tablet**

**Perfect for quick visualization, property inspection, and classification verification!**

**Open now**: `/ifc-viewer.html` or click "Open IFC Viewer" in ClassMap! ???
