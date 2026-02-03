# ?? Database Admin - Quick Reference

## Access
**Sidebar Menu** ? **Database Admin** (gear icon)

---

## ?? Quick Actions

### Add Standard
```
Fields: Number*, Name*, Version, Date, Description
Features: Duplicate detection, Auto-validation
```

### Add Code
```
Fields: Standard*, Code*, Name*, Description
Features: Real-time duplicate check
```

### Add Crosswalk
```
Fields: Source Standard*, Source Code*, Target Standard*, Target Code*, Type, Notes
Types: Equivalent | Broader | Narrower | Related
```

---

## ?? Bulk Import

### Steps
1. **Download Template** ? Choose type (Codes/Crosswalks/Standards)
2. **Fill Template** ? Use Excel/CSV
3. **Drag & Drop** ? Or click to browse
4. **Preview** ? Verify data
5. **Confirm** ? Import all

### File Formats
- Excel: `.xlsx`, `.xls`
- CSV: `.csv`
- Max Size: ~10MB / 5000 rows

---

## ?? Inline Editor

### Actions
| Icon | Action | Shortcut |
|------|--------|----------|
| ?? | Edit row | Click cell |
| ? | Save | Enter |
| ? | Cancel | Esc |
| ??? | Delete | - |

### Batch Operations
1. **Select rows** ? Check boxes
2. **Choose action** ? Edit Selected / Delete Selected
3. **Confirm** ? Apply changes

---

## ?? Relationship Builder

### Quick Build
```
Source Standard ? Source Code
        ? (Relationship Type)
Target Standard ? Target Code
```

### Workflow
1. Add relationship rows (click +)
2. Fill source/target selections
3. Choose relationship type
4. Save All Relationships

---

## ?? Validation

### Quick Scans
- **Find Duplicates** ? Same codes in one standard
- **Find Orphaned** ? Codes without valid parents
- **Find Missing** ? Incomplete records
- **Run All Checks** ? Complete validation

### Fix Actions
- One-click auto-fix for common issues
- Preview changes before applying
- Severity levels: Error ?? | Warning ?? | Info ??

---

## ?? Pro Tips

### Import
? Always download template first  
? Preview before importing  
? Start with small test batch  
? Export backup before major changes  

### Editing
? Use batch for identical changes  
? Watch for duplicate warnings  
? Tab through fields quickly  
? Save frequently  

### Quality
? Run validation weekly  
? Fix errors before warnings  
? Document complex mappings  
? Test crosswalks after creation  

---

## ?? Common Issues

### Import Errors
**Cause**: Wrong format  
**Fix**: Use provided template

### Duplicates
**Cause**: Code already exists  
**Fix**: Check validation panel

### Can't Save
**Cause**: Missing required field  
**Fix**: Fill all * required fields

### Empty Dropdowns
**Cause**: No data loaded  
**Fix**: Select parent first, refresh if needed

---

## ?? Template Formats

### Codes Template
```
StandardID | Code | Name | Description
    1      | ABC  | Name | Optional text
```

### Crosswalks Template
```
SourceStdID | SourceCodeID | TargetStdID | TargetCodeID | Type | Notes
     1      |      100     |      2      |      200     | eq   | Optional
```

### Standards Template
```
StandardNumber | Name | Version | PubDate | Description
ISO-123:2024   | Name |  1.0    | 2024-01  | Optional
```

---

## ?? Shortcuts

| Key | Action |
|-----|--------|
| `Ctrl+A` | Select all |
| `Tab` | Next field |
| `Enter` | Save |
| `Esc` | Cancel |
| `Del` | Delete selected |

---

## ?? Related Guides

- [Full Database Admin Guide](DATABASE_ADMIN_GUIDE.md)
- [Import/Export Guide](NEW_FEATURES_GUIDE.md)
- [Data Validation Guide](CLEANUP_GUIDE.md)

---

**Quick Help**: Hover over any field for tooltips | Click ? icons for context help
