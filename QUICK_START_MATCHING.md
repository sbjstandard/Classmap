# ?? Quick Reference: Auto-Matching Commands

## Instant Start

```javascript
// Login first, then open console (F12) and run:

// 1. Match everything automatically
await app.autoMap();

// 2. Match specific standards (replace IDs with your standard IDs)
await app.autoMap(1, 5);

// 3. Match one standard to all others
await app.autoMap(1);
```

## Your Standards (Reference)

| ID | Standard | Codes |
|----|----------|-------|
| 1 | NS 3451:2022 | 291 |
| 2 | NS 3457-8:2021 | 260 |
| 3 | NS 3420:2024 | 1,108 |
| 4 | NS 3450:2014 | 40 |
| 5 | IEC 81346-2:2019 | 643 |
| 6 | ISO 16739-1:2024 | 747 |
| 7 | IFC 4.3 PredefinedType | 710 |

## Common Workflows

### ?? Recommended: Match Related Standards

```javascript
// Norwegian building standards
await app.autoMap(1, 2);  // NS 3451 ? NS 3457-8
await app.autoMap(1, 3);  // NS 3451 ? NS 3420
await app.autoMap(3, 4);  // NS 3420 ? NS 3450

// International standards
await app.autoMap(5, 6);  // IEC ? ISO
await app.autoMap(6, 7);  // ISO ? IFC

// Bridge to IFC
await app.autoMap(1, 7);  // NS 3451 ? IFC
await app.autoMap(3, 7);  // NS 3420 ? IFC
```

### ?? Preview Before Creating

```javascript
// Find matches without creating crosswalks
const report = await app.findMatches(1, 5, 0.8);

// Review top matches
console.table(report.potentialMatches.slice(0, 20));

// Create only if satisfied
await app.createCrosswalksFromMatches(report.potentialMatches);
```

### ?? Custom Settings

```javascript
// High confidence only
await app.autoMap(1, 5, {
    minConfidence: 0.9,
    autoCreateThreshold: 0.95
});

// Include more potential matches
await app.autoMap(1, 5, {
    minConfidence: 0.6,
    autoCreateThreshold: 0.85
});

// Exact matches only
await app.autoMap(1, 5, {
    useExactMatch: true,
    useFuzzyMatch: false,
    useKeywordMatch: false
});
```

## Maintenance Commands

```javascript
// Check data quality before matching
await app.checkDataQuality();

// Clean invalid crosswalks
await app.cleanupCrosswalks(false);

// Validate crosswalks
await app.validateCrosswalks();
```

## Expected Results

### First Run (All Standards)
```javascript
await app.autoMap();
```
**Expected:** 800-1,200 crosswalks created in 10-30 seconds

### Specific Pair
```javascript
await app.autoMap(1, 7);  // NS 3451 ? IFC
```
**Expected:** 150-200 crosswalks created in 2-5 seconds

## Troubleshooting

### ? No matches found?
```javascript
// Lower the confidence threshold
await app.findMatches(1, 5, 0.5);
```

### ? Too many low-quality matches?
```javascript
// Increase threshold
await app.autoMap(1, 5, { minConfidence: 0.9 });
```

### ? API error?
```javascript
// Check you're logged in
app.token  // Should show a token

// Re-login if needed
// Then try again
```

## ?? Match Confidence Guide

| Score | Quality | Recommended Action |
|-------|---------|-------------------|
| 95-100% | Excellent | Auto-create |
| 85-95% | Very Good | Auto-create |
| 70-85% | Good | Review first |
| 50-70% | Fair | Manual verification needed |
| <50% | Poor | Likely not a match |

## Pro Tips

1. **Start conservative:** Use high thresholds first
2. **Match by category:** Do related standards together
3. **Review samples:** Check first 10-20 matches before bulk creating
4. **Clean first:** Run `cleanupCrosswalks()` before matching
5. **Verify after:** Run `checkDataQuality()` to see improvements

## One-Liner Scripts

```javascript
// Quick audit and match
await app.checkDataQuality(); await app.autoMap();

// Clean and rematch
await app.cleanupCrosswalks(false); await app.autoMap();

// Match all Norwegian standards
[1,2,3,4].forEach(async (id) => await app.autoMap(id));

// Preview all potential matches
for(let i=1; i<=7; i++) { 
    for(let j=i+1; j<=7; j++) {
        const r = await app.findMatches(i, j, 0.8);
        console.log(`${i}?${j}: ${r.totalMatches} matches`);
    }
}
```

## API Endpoints (Alternative)

If you prefer using HTTP directly:

```http
# Find matches
GET /api/Matching/find-matches/1/5?minConfidence=0.7

# Auto-map
POST /api/Matching/auto-map
Content-Type: application/json

{
  "options": {
    "sourceStandardId": 1,
    "targetStandardId": 5,
    "minimumConfidence": 0.7
  },
  "autoCreateThreshold": 0.9
}
```

## Need Help?

Check the full guides:
- `AUTO_MATCHING_GUIDE.md` - Complete documentation
- `CLEANUP_GUIDE.md` - Data validation info

---

**Ready to start?** Run this now:

```javascript
await app.autoMap();
```

?? Your codes will be matched automatically!
