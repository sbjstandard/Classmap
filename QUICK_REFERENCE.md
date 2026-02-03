# ?? ClassMap Quick Reference Card

## ? Most Used Commands

```javascript
// Data Quality
await app.checkDataQuality();           // Overall health check
await app.getMappingCoverage();         // See completion %
await app.validateCrosswalks();         // Find invalid data

// Auto-Matching
await app.autoMap();                    // Match everything
await app.autoMap(1, 5);                // Match two standards
await app.cleanupCrosswalks(false);     // Delete invalid data

// Export/Import
await app.exportCodes();                // Export all codes
await app.exportCodes(1);               // Export one standard
await app.exportCrosswalks();           // Export all mappings
// Import: Use file input (see guide)

// Activity
app.showRecentActivity();               // Last 10 actions
```

## ?? Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Ctrl+K` | Search |
| `Ctrl+M` | New Mapping |
| `Ctrl+E` | Export |
| `Esc` | Close |

## ?? Your Standards

| ID | Standard | Codes |
|----|----------|-------|
| 1 | NS 3451:2022 | 291 |
| 2 | NS 3457-8:2021 | 260 |
| 3 | NS 3420:2024 | 1,108 |
| 4 | NS 3450:2014 | 40 |
| 5 | IEC 81346-2:2019 | 643 |
| 6 | ISO 16739-1:2024 | 747 |
| 7 | IFC 4.3 | 710 |

## ?? Common Workflows

### Daily Workflow
```javascript
// 1. Check health
await app.checkDataQuality();

// 2. Work on mappings...

// 3. Export backup
await app.exportCrosswalks();
```

### New Project Setup
```javascript
// 1. Clean
await app.cleanupCrosswalks(false);

// 2. Auto-map
await app.autoMap();

// 3. Check
await app.getMappingCoverage();
```

### Import New Standard
```javascript
// 1. Import CSV (file upload)
// 2. Auto-map
await app.autoMap(7); // New standard ID

// 3. Verify
await app.getMappingCoverage();
```

## ?? Troubleshooting

```javascript
// Lost? Check what you did
app.showRecentActivity();

// API not working? Check token
console.log(app.token);

// Re-login if needed
app.logout();
```

## ?? Best Practices

? **DO:**
- Export before major changes
- Use auto-map first, review after
- Check coverage regularly
- Use keyboard shortcuts

? **DON'T:**
- Delete without backup
- Auto-map with <0.7 confidence
- Skip validation checks
- Work without activity tracking

## ?? Power User Tricks

```javascript
// Batch map all pairs
const pairs = [[1,2], [1,7], [3,4], [5,6]];
for (const [s,t] of pairs) {
    await app.autoMap(s, t);
}

// Export everything
await app.exportCodes();
await app.exportCrosswalks();

// Complete audit
await app.checkDataQuality();
await app.getMappingCoverage();
await app.validateCrosswalks();
app.showRecentActivity();
```

## ?? Help

- **Console errors?** ? Check Network tab (F12)
- **API 401?** ? Re-login
- **Lost changes?** ? Check activity log
- **Need more?** ? Read `NEW_FEATURES_GUIDE.md`

---

**Print this card and keep it handy!** ??
