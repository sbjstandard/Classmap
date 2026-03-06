# IFC Viewer Implementation Notes

## Current Status

The IFC viewer has been updated to use `web-ifc` v0.0.51 for actual IFC parsing instead of showing placeholders.

## Implementation Details

### Libraries Used
- **Three.js** v0.160.0 - 3D rendering
- **web-ifc** v0.0.51 - IFC file parsing

### Known Issues & Solutions

#### Issue 1: web-ifc API Complexity
The web-ifc library has a complex API that requires proper geometry extraction.

**Temporary Solution:**
The viewer now attempts to parse IFC files using the web-ifc API. If parsing fails, it will show an error message with details.

#### Issue 2: Large File Performance
Large IFC files (>50MB) may take significant time to parse and render.

**Solution:**
- Loading indicator shows progress
- Error messages explain if file is too large
- Future: Add level-of-detail (LOD) support

## Alternative Approach (Recommended)

For production use, consider using **IFC.js** (formerly web-ifc-three):

```html
<!-- Include IFC.js viewer -->
<script src="https://unpkg.com/web-ifc-viewer@latest/dist/web-ifc-viewer.js"></script>
```

### Advantages
- Simpler API
- Better documentation
- Built-in property extraction
- Material/color support
- Performance optimizations

### Example Implementation
```javascript
const viewer = new IfcViewerAPI({ 
    container: document.getElementById('viewer-container')
});

await viewer.IFC.loadIfcUrl('path/to/file.ifc');
```

## Current Implementation Features

? **Working:**
- 3D scene initialization
- Camera controls (rotate, zoom)
- Grid and axes display
- File upload interface
- Error handling

?? **Partial:**
- IFC geometry parsing (may fail on complex files)
- Property extraction (basic)

? **Not Yet Implemented:**
- Materials and colors from IFC
- Spatial hierarchy navigation
- Classification code display
- Export enriched IFC

## Testing

### Test Files
1. **Small IFC** (<1MB) - Should load quickly
2. **Medium IFC** (1-10MB) - May take 10-30 seconds
3. **Large IFC** (>10MB) - May fail or timeout

### Expected Behavior
1. Click "Load IFC File"
2. Select .ifc file
3. See "Parsing IFC file..." message
4. Model should appear in 3D view
5. Info panel shows file details
6. Can rotate/zoom model

## Next Steps

### Short Term
1. Test with your specific IFC file
2. Add better error messages
3. Add progress bar for loading

### Medium Term
1. Implement full IFC.js integration
2. Add property panel
3. Add classification display
4. Add search/filter

### Long Term
1. Add IFC enrichment workflow
2. Export enriched IFC
3. Batch processing
4. Cloud storage integration

## Troubleshooting

### Error: "Cannot read properties of undefined"
- **Cause:** web-ifc API change or WASM loading issue
- **Fix:** Check browser console for details, try smaller file

### Error: "Failed to load WASM"
- **Cause:** CDN issue or browser compatibility
- **Fix:** Check internet connection, try different browser

### Model Not Showing
- **Cause:** Geometry extraction failed
- **Fix:** Check if IFC file is valid, try exporting from source software

### Performance Issues
- **Cause:** Large file or complex geometry
- **Fix:** Reduce model size, simplify geometry, use LOD

## Resources

- [web-ifc Documentation](https://github.com/IFCjs/web-ifc)
- [IFC.js Documentation](https://ifcjs.github.io/info/)
- [Three.js Documentation](https://threejs.org/docs/)
- [IFC Schema](https://standards.buildingsmart.org/IFC/)

## Support

If the viewer isn't working:
1. Check browser console (F12) for errors
2. Try with a small test IFC file first
3. Verify file is valid IFC format
4. Consider using IFC.js viewer instead

---

**Last Updated:** 2024
**Version:** 1.0 (web-ifc implementation)
