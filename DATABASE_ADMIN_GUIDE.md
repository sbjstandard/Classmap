# ??? Database Administration Guide

The ClassMap Database Administration interface makes it easy to manually maintain your classification database with powerful tools for bulk operations, inline editing, and data validation.

## ?? Access

Navigate to **Database Admin** from the sidebar menu (gear icon).

---

## ?? Quick Add Features

### One-Click Shortcuts

The Quick Add panel provides instant access to the most common tasks:

#### ? Add Standard
- **Validation**: Real-time duplicate detection
- **Required Fields**: Standard Number, Name
- **Optional**: Version, Publication Date, Description
- **Auto-Check**: Warns if similar standards exist

#### ? Add Classification Code
- **Smart Selection**: Dropdown lists all available standards
- **Required Fields**: Standard, Code, Name
- **Validation**: Checks for duplicate codes within the same standard
- **Rich Description**: Multi-line description field

#### ? Add Crosswalk
- **Visual Builder**: See source ? target relationship
- **Relationship Types**: Equivalent, Broader, Narrower, Related
- **Dynamic Loading**: Codes load automatically when you select a standard
- **Notes Field**: Add contextual information

#### ? Add Item
- Opens the standard item creation modal
- Full integration with existing item workflows

---

## ?? Bulk Import

### Drag & Drop Interface

**Easy File Upload:**
1. Drag Excel (.xlsx, .xls) or CSV files into the drop zone
2. Or click "Choose File" to browse
3. Preview your data before importing
4. Confirm to import all records

### Download Templates

Pre-formatted Excel templates ensure your data is structured correctly:

- **Codes Template**: StandardID, Code, Name, Description
- **Crosswalks Template**: SourceStandardID, SourceCodeID, TargetStandardID, TargetCodeID, Relationship
- **Standards Template**: StandardNumber, Name, Version, PublicationDate, Description

### Import Process

```
1. Upload File
   ?
2. Auto-Detection (File type & data structure)
   ?
3. Preview Data (First 10 rows shown)
   ?
4. Validation (Duplicate checking, required fields)
   ?
5. Confirm Import
   ?
6. Progress Tracking
   ?
7. Summary Report (Success, Errors, Skipped)
```

### Error Handling

The import process provides detailed feedback:
- **? Success**: Records imported successfully
- **? Errors**: Invalid data, missing required fields
- **?? Skipped**: Duplicates or records with warnings

---

## ?? Inline Editor

### Real-Time Editing

**Features:**
- ? **Click-to-Edit**: Click any editable cell to start editing
- ? **Auto-Save**: Changes save immediately when you click Save
- ? **Validation**: Real-time duplicate detection and required field checking
- ? **Bulk Select**: Select multiple rows for batch operations
- ? **Add New Rows**: Add fresh records with the "Add New Row" button

### Edit Workflow

1. **Click Edit icon** (pencil) on any row
2. **Edit fields** inline (cells turn yellow to show editing mode)
3. **Click Save** (checkmark) to save changes
4. **Or Cancel** (X) to discard changes

### Batch Operations

**Select Multiple Rows:**
1. Check the checkbox for each row you want to modify
2. Batch Actions Bar appears at the bottom
3. Choose action:
   - **Edit Selected**: Apply changes to all selected rows
   - **Delete Selected**: Remove multiple records at once

### Data Types Supported

- **Classification Codes**: Edit code values, names, descriptions
- **Crosswalks**: Modify relationships between codes
- **Standards**: Update standard details
- **Items**: Manage building component items

---

## ?? Relationship Builder

### Visual Crosswalk Creation

Build complex relationships between classification systems:

**How It Works:**
1. Select **Source Standard** (e.g., NS 3451)
2. Select **Source Code** from that standard
3. Choose **Relationship Type**:
   - **Equivalent** (=): Codes have the same meaning
   - **Broader** (?): Target is more general
   - **Narrower** (?): Target is more specific
   - **Related** (~): Codes are related but not equivalent
4. Select **Target Standard** (e.g., IFC 4.3)
5. Select **Target Code**
6. Add optional **Notes**

**Multiple Relationships:**
- Click "Add Relationship" to create another row
- Build multiple crosswalks at once
- "Save All Relationships" commits all at once
- "Clear All" to start over

---

## ?? Data Validation

### Quality Checks

Run automated scans to find data issues:

#### ?? Find Duplicates
- Detects duplicate codes within the same standard
- Identifies duplicate standard numbers
- Shows exact matches for review

#### ?? Find Orphaned Records
- Classification codes without a valid standard
- Crosswalks referencing deleted codes
- Items mapped to non-existent codes

#### ?? Find Missing Data
- Standards without codes
- Items without any classifications
- Incomplete crosswalk relationships

#### ?? Run All Checks
- Comprehensive database scan
- Generates full quality report
- Prioritized by severity:
  - **?? Errors**: Critical issues blocking functionality
  - **?? Warnings**: Data inconsistencies
  - **?? Suggestions**: Improvement opportunities

### Auto-Fix Options

For common issues, one-click fixes are available:
- Remove duplicate entries
- Delete orphaned records
- Create reverse crosswalks automatically
- Fill in missing required data

---

## ?? Tips & Best Practices

### For Bulk Imports

1. **Always download the template first** - Ensures correct column structure
2. **Preview before importing** - Catch issues early
3. **Start small** - Test with 5-10 records before importing hundreds
4. **Back up first** - Export existing data before major imports

### For Inline Editing

1. **Use batch operations** for identical changes across multiple records
2. **Edit one field at a time** for complex changes
3. **Watch for duplicate warnings** - They appear in real-time
4. **Use keyboard shortcuts**: Tab to next field, Enter to save

### For Relationship Building

1. **Build hierarchies first** - Start with broader ? narrower relationships
2. **Document complex mappings** - Use the notes field liberally
3. **Create reverse mappings** - If A maps to B, often B should map to A
4. **Validate with translator** - Test crosswalks in the Translator section

### For Data Quality

1. **Run validation weekly** - Catch issues early
2. **Fix errors before warnings** - Prioritize by severity
3. **Review auto-fix suggestions** - Understand what will change
4. **Export before bulk fixes** - Safety first

---

## ?? Common Workflows

### Scenario 1: Adding a New Standard System

```
1. Quick Add ? Add Standard
   - Enter: ISO 16739-1:2024
   - Name: IFC 4.3
   - Version: 4.3

2. Bulk Import ? Download Codes Template
   - Fill with all IFC codes in Excel
   - Drag & drop to import

3. Relationship Builder
   - Map to existing Norwegian standards
   - Create bidirectional crosswalks

4. Validation ? Run All Checks
   - Verify import success
   - Fix any issues found
```

### Scenario 2: Cleaning Up Database

```
1. Validation ? Find Duplicates
   - Review duplicate codes
   - Merge or delete duplicates

2. Validation ? Find Orphaned Records
   - Clean up orphaned crosswalks
   - Remove invalid references

3. Validation ? Find Missing Data
   - Fill in missing descriptions
   - Complete incomplete records

4. Export current state
   - Backup cleaned data
```

### Scenario 3: Migrating from Excel

```
1. Bulk Import ? Download Template
   - Map your Excel columns to template format
   - Copy data into template

2. Preview Import
   - Verify data looks correct
   - Check for errors/warnings

3. Confirm Import
   - Watch progress
   - Review summary

4. Inline Editor ? Edit Any Issues
   - Fix any import errors
   - Refine descriptions
```

---

## ?? Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+A` | Select all rows |
| `Tab` | Next field while editing |
| `Shift+Tab` | Previous field |
| `Enter` | Save row |
| `Esc` | Cancel edit |
| `Delete` | Delete selected rows |

---

## ?? Safety Features

### Built-in Protections

1. **Confirmation Dialogs**: Delete operations require confirmation
2. **Duplicate Detection**: Real-time warnings prevent accidental duplicates
3. **Validation Rules**: Required fields enforced before saving
4. **Transaction Safety**: Bulk operations can be rolled back
5. **Audit Trail**: Changes are logged (if enabled in settings)

### Undo/Rollback

- Import operations can be reviewed before finalizing
- Batch deletes show preview of affected records
- Edit mode can be cancelled without saving

---

## ?? Template Format Reference

### Codes Template Columns

| Column | Type | Required | Example |
|--------|------|----------|---------|
| StandardID | Integer | Yes | 1 |
| Code | Text | Yes | IfcWall |
| Name | Text | Yes | Wall |
| Description | Text | No | A vertical construction element... |

### Crosswalks Template Columns

| Column | Type | Required | Example |
|--------|------|----------|---------|
| SourceStandardID | Integer | Yes | 1 |
| SourceCodeID | Integer | Yes | 100 |
| TargetStandardID | Integer | Yes | 2 |
| TargetCodeID | Integer | Yes | 205 |
| RelationshipType | Text | Yes | equivalent |
| Notes | Text | No | Direct 1:1 mapping |

### Standards Template Columns

| Column | Type | Required | Example |
|--------|------|----------|---------|
| StandardNumber | Text | Yes | ISO 16739-1:2024 |
| Name | Text | Yes | IFC 4.3 |
| Version | Text | No | 4.3 |
| PublicationDate | Date | No | 2024-01-01 |
| Description | Text | No | Industry Foundation Classes... |

---

## ? FAQ

**Q: Can I edit codes from multiple standards at once?**  
A: Yes! Use the inline editor, select rows from different standards, and use "Edit Selected" for batch changes.

**Q: What happens if I import a file with duplicate codes?**  
A: The system detects duplicates and skips them. You'll see the count in the import summary.

**Q: Can I undo a bulk import?**  
A: Not automatically, but you should export your data before major imports. You can then re-import the backup if needed.

**Q: How do I know if my template is formatted correctly?**  
A: Use the preview feature after uploading. It will show how your data will be interpreted before finalizing the import.

**Q: Can I add custom relationship types?**  
A: Currently limited to: Equivalent, Broader, Narrower, Related. Custom types can be added via the API.

**Q: What's the maximum file size for bulk import?**  
A: Recommended: <10MB or <5000 rows for best performance. Larger files should be split.

---

## ?? Troubleshooting

### Import Fails

**Problem**: File upload returns an error  
**Solution**:
1. Verify file is .xlsx, .xls, or .csv
2. Check template format matches exactly
3. Ensure all required columns are present
4. Remove any special characters from data

### Duplicate Warnings Won't Go Away

**Problem**: Still seeing duplicates after deletion  
**Solution**:
1. Run Validation ? Find Duplicates
2. Verify all instances are truly deleted
3. Clear browser cache
4. Reload the page

### Changes Not Saving

**Problem**: Edits disappear after refreshing  
**Solution**:
1. Ensure you clicked Save (checkmark icon)
2. Check for error messages
3. Verify required fields are filled
4. Check network connection

### Relationship Builder Not Loading Codes

**Problem**: Code dropdowns stay empty  
**Solution**:
1. Verify the standard has codes
2. Check that you selected a standard first
3. Refresh the page
4. Check browser console for errors

---

## ?? Video Tutorials

Coming soon! Check the Help menu for the latest training resources.

---

**Need Help?** Contact support or check the main documentation for more details.
