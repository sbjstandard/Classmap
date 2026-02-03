# ?? Item Mapping Viewer - Feature Documentation

## Overview
Click on any item in the Items list to view all classification codes from different standards that the item is mapped to.

## Features

### 1. Clickable Items Table
- **Entire row is clickable** - Click anywhere on an item row to view its mappings
- **Visual feedback** - Rows highlight on hover to indicate they're clickable
- **Dedicated button** - "View Mappings" button for explicit action
- **Helper text** - Each item shows "Click to view all mappings" hint

### 2. Mapping Modal Display

The modal shows three key sections:

#### A. **Mappings by Standard**
- **Grid layout** - Classification codes organized by standard
- **Visual cards** - Each standard gets its own card with:
  - Standard number and name
  - Count badge showing how many codes
  - List of all mapped codes with:
    - Code number
    - Code name
    - Description (when available)

#### B. **All Crosswalk Details**
- **Expandable section** - Details element that can be collapsed/expanded
- **Complete crosswalk information**:
  - Source system and target system
  - Source code and target code details
  - Relationship type
  - Notes
  - Visual arrows showing direction

#### C. **Summary Header**
- Item name and ID
- Total number of crosswalks
- Quick overview statistics

## API Endpoint

### `GET /api/Items/{id}/mappings`

Returns comprehensive mapping data for an item.

**Response Structure:**
```json
{
  "item": {
    "id": 53,
    "name": "Arbeidslampe på bord"
  },
  "totalMappings": 6,
  "mappingsByStandard": [
    {
      "standardId": 1,
      "standardName": "Bygningsdelstabell...",
      "standardNumber": "NS 3451:2022",
      "codes": [
        {
          "id": 8162,
          "code": "442",
          "name": "Belysning",
          "description": "..."
        }
      ]
    }
  ],
  "allMappings": [
    {
      "crosswalkId": 1,
      "sourceSystem": {...},
      "sourceCode": {...},
      "targetSystem": {...},
      "targetCode": {...},
      "relationshipType": null,
      "notes": null,
      "addedDate": "2025-03-19"
    }
  ]
}
```

## User Experience

### How to Use:
1. Navigate to the **Items** section
2. Find the item you want to inspect
3. **Either**:
   - Click anywhere on the item row, OR
   - Click the "View Mappings" button
4. A modal opens showing:
   - All standards the item is mapped to
   - All classification codes within each standard
   - Detailed crosswalk relationships

### Visual Design:
- **Responsive grid** - Adapts to screen size
- **Color-coded badges** - Show count at a glance
- **Hover effects** - Cards lift and highlight on hover
- **Smooth scrolling** - For long lists of codes
- **Collapsible details** - Keep interface clean

## Benefits

### For Users:
- ? **Quick overview** - See all mappings at once
- ? **Organized by standard** - Easy to find specific classification system
- ? **Full context** - Code numbers, names, and descriptions
- ? **Relationship details** - Understand crosswalk connections

### For Analysis:
- ?? Identify which standards an item is mapped to
- ?? Verify mapping completeness
- ?? Find gaps in classification coverage
- ?? Understand cross-standard relationships

## Technical Details

### Frontend (JavaScript)
- **Function**: `app.showItemMappings(itemId)`
- **Location**: `wwwroot/js/app.js`
- **Modal system**: Reuses existing modal overlay
- **Error handling**: Graceful fallback for failed API calls

### Backend (C#)
- **Controller**: `ItemsController`
- **Method**: `GetItemMappings(short id)`
- **Location**: `Controllers/ItemsController.cs`
- **Authentication**: Required (uses `[Authorize]`)

### Styling
- **File**: `wwwroot/css/item-mappings.css`
- **Features**:
  - Responsive grid layout
  - Custom scrollbars
  - Hover effects
  - Badge styling
  - Collapsible details styling

## Example Use Cases

### 1. Quality Assurance
**Scenario**: Verify an item has been mapped to all required standards

**Steps**:
1. Click on "Bordlampe" item
2. Review "Mappings by Standard" section
3. Check if all 7 standards are present
4. Identify any missing mappings

### 2. Cross-Reference Lookup
**Scenario**: Find equivalent codes across different classification systems

**Steps**:
1. Click on item
2. Look at each standard card
3. Note the code numbers for each system
4. Use for documentation or reports

### 3. Data Validation
**Scenario**: Ensure crosswalks point to correct codes

**Steps**:
1. Click on item
2. Expand "All Crosswalk Details"
3. Verify source ? target relationships
4. Check for any orphaned or invalid mappings

## Performance Considerations

- **Single API call** - All data fetched in one request
- **Server-side joins** - Database handles relationships efficiently
- **Client-side rendering** - Fast modal display
- **Lazy loading** - Only loads when modal opens

## Future Enhancements

Potential improvements:
- ?? **Edit in place** - Modify crosswalks directly from modal
- ?? **Export** - Save mappings to CSV/Excel
- ?? **Search/filter** - Find specific codes within modal
- ?? **Visual diagram** - Graph showing relationships
- ?? **Customizable view** - Toggle between grid and list
- ?? **Deep linking** - Share URL to specific item's mappings

## Troubleshooting

### Modal doesn't open
- **Check console** for JavaScript errors
- **Verify authentication** - User must be logged in
- **Check network tab** - API call may have failed

### No mappings shown
- **Expected behavior** if item has no crosswalks
- **Verify data** - Check database for crosswalks with this ItemID

### Codes missing
- **Data integrity** - May indicate orphaned crosswalks
- **Check console warnings** - Will log mismatched standardIDs

## Summary

This feature provides a comprehensive, user-friendly way to view all classification mappings for any item in the system. It combines clear visual design with powerful data organization to help users quickly understand complex cross-standard relationships.

**Key Benefit**: Transform from scattered crosswalk rows to organized, meaningful mapping overview with a single click! ??
