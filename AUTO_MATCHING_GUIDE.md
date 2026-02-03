# Auto-Matching Guide

## ?? Intelligent Code Matching System

The auto-matching system uses multiple strategies to find similar classification codes across different standards and automatically create crosswalk mappings.

## ?? Quick Start

### 1. **Match Between Two Specific Standards**

```javascript
// Example: Find matches between NS 3451:2022 (ID: 1) and IEC 81346-2:2019 (ID: 5)
await app.autoMap(1, 5);
```

This will:
- Find all matching codes between the two standards
- Create crosswalks for matches with 90%+ confidence
- Show you what was mapped

### 2. **Match One Standard Against All Others**

```javascript
// Find matches for NS 3451:2022 against all other standards
await app.autoMap(1);
```

### 3. **Match Everything** (Comprehensive Mapping)

```javascript
// Find all possible matches across all standards
await app.autoMap();
```

## ?? Matching Strategies

The system uses 7 different matching techniques:

### 1. **Exact Code Match** (100% confidence)
- Codes are identical (case-insensitive)
- Example: "UAC" = "uac"

### 2. **Exact Name Match** (95% confidence)
- Names are identical
- Example: "Light Fixture" = "Light fixture"

### 3. **Fuzzy Code Similarity** (85% max confidence)
- Uses Levenshtein distance algorithm
- Example: "UAC" ? "UACC" (80% similar)

### 4. **Fuzzy Name Similarity** (80% max confidence)
- Calculates name similarity
- Example: "Electrical Panel" ? "Electric Panel" (90% similar)

### 5. **Description Similarity** (60% max confidence)
- Compares full descriptions
- Useful for detailed technical specs

### 6. **Partial Code Match** (70% max confidence)
- Finds common components in codes
- Example: "IFC.LIGHT.001" and "LIGHT.002" share "LIGHT"

### 7. **Keyword Match** (65% max confidence)
- Extracts and compares meaningful keywords
- Ignores common words (the, and, of, etc.)
- Example: "Industrial Lighting System" matches "Industrial System Lighting"

## ??? Advanced Usage

### Custom Confidence Thresholds

```javascript
// Only find very confident matches (90%+)
await app.findMatches(1, 5, 0.9);

// Include more potential matches (70%+)
await app.findMatches(1, 5, 0.7);
```

### Preview Without Creating Crosswalks

```javascript
// Just find matches, don't create anything
const report = await app.findMatches(1, 5);

// Review matches in console
console.table(report.potentialMatches);

// Manually create crosswalks from selected matches
const topMatches = report.potentialMatches.slice(0, 10);
await app.createCrosswalksFromMatches(topMatches);
```

### Custom Options

```javascript
await app.autoMap(1, 5, {
    minConfidence: 0.7,              // Minimum match confidence to consider
    autoCreateThreshold: 0.95,       // Only auto-create for 95%+ matches
    maxResults: 500,                 // Limit results
    useExactMatch: true,             // Enable exact matching
    useNameMatch: true,              // Enable name matching
    useFuzzyMatch: true,             // Enable fuzzy matching
    useDescriptionMatch: false,      // Disable description matching
    usePartialMatch: true,           // Enable partial matching
    useKeywordMatch: true            // Enable keyword matching
});
```

## ?? Real-World Examples

### Example 1: Map IFC to Norwegian Standards

```javascript
// IFC 4.3 PredefinedType (ID: 7) ? NS 3451:2022 (ID: 1)
await app.autoMap(7, 1, {
    minConfidence: 0.8,
    autoCreateThreshold: 0.9
});
```

**Expected Output:**
```
=== AUTO-MAPPING RESULTS ===
Total matches found: 145
Matches above 90% confidence: 87
Crosswalks created: 87
Duration: 2.34s
```

### Example 2: Comprehensive Standard Mapping

```javascript
// Map NS 3420:2024 to all related standards
await app.autoMap(3, null, {
    minConfidence: 0.75,
    autoCreateThreshold: 0.85,
    maxResults: 1000
});
```

### Example 3: Review Before Creating

```javascript
// Step 1: Find matches
const report = await app.findMatches(1, 5, 0.8);

// Step 2: Review in console
console.table(report.potentialMatches.map(m => ({
    From: `${m.sourceCode.code} - ${m.sourceCode.name}`,
    To: `${m.targetCode.code} - ${m.targetCode.name}`,
    Confidence: (m.confidenceScore * 100).toFixed(1) + '%',
    Reason: m.reason
})));

// Step 3: Create crosswalks for high-confidence matches only
const highConfidenceMatches = report.potentialMatches.filter(m => m.confidenceScore >= 0.9);
await app.createCrosswalksFromMatches(highConfidenceMatches);
```

## ?? Understanding the Results

### Match Report Structure

```javascript
{
    totalMatches: 234,
    durationSeconds: 3.45,
    potentialMatches: [
        {
            sourceCode: { code: "UAC", name: "Lighting", standardID: 1 },
            targetCode: { code: "UAC", name: "Light Fixture", standardID: 5 },
            confidenceScore: 1.0,
            matchType: "Exact Code Match",
            reason: "Codes are identical: 'UAC'"
        }
    ]
}
```

### Confidence Score Interpretation

| Score | Meaning | Action |
|-------|---------|--------|
| 1.0 | Perfect match | Auto-create confidently |
| 0.95+ | Very high confidence | Auto-create |
| 0.85-0.95 | High confidence | Review and create |
| 0.70-0.85 | Medium confidence | Manual review recommended |
| <0.70 | Low confidence | Probably not a match |

## ? Best Practices

### 1. **Start with High Confidence**
```javascript
// First pass: Only create very confident matches
await app.autoMap(1, 5, { autoCreateThreshold: 0.95 });

// Second pass: Review medium confidence matches
const report = await app.findMatches(1, 5, 0.75);
```

### 2. **Match by Category**
```javascript
// Match specific standard pairs that should align
const pairs = [
    [1, 2],  // NS 3451:2022 ? NS 3457-8:2021
    [1, 7],  // NS 3451:2022 ? IFC 4.3
    [3, 4],  // NS 3420:2024 ? NS 3450:2014
];

for (const [source, target] of pairs) {
    await app.autoMap(source, target);
}
```

### 3. **Progressive Matching**
```javascript
// Step 1: Exact matches only
await app.autoMap(1, 5, {
    minConfidence: 0.95,
    useExactMatch: true,
    useFuzzyMatch: false,
    usePartialMatch: false
});

// Step 2: Add fuzzy matching
await app.autoMap(1, 5, {
    minConfidence: 0.85,
    useFuzzyMatch: true
});

// Step 3: Keyword matching for remaining codes
await app.autoMap(1, 5, {
    minConfidence: 0.75,
    useKeywordMatch: true
});
```

## ??? Workflow Example

### Complete Mapping Workflow

```javascript
// 1. Check current data quality
await app.checkDataQuality();

// 2. Clean up invalid crosswalks first
await app.cleanupCrosswalks(false);

// 3. Auto-map with high confidence
await app.autoMap(null, null, { autoCreateThreshold: 0.95 });

// 4. Review medium confidence matches
const report = await app.findMatches(1, 5, 0.75);
console.table(report.potentialMatches);

// 5. Manually create selected matches
const selectedMatches = report.potentialMatches.filter(m => 
    m.matchType === 'Similar Name' && m.confidenceScore >= 0.8
);
await app.createCrosswalksFromMatches(selectedMatches);

// 6. Verify results
await app.checkDataQuality();
```

## ?? Performance Tips

### For Large Datasets

```javascript
// Limit results to avoid browser slowdown
await app.autoMap(null, null, {
    maxResults: 500,
    minConfidence: 0.8
});

// Process one standard at a time
for (let stdId = 1; stdId <= 7; stdId++) {
    await app.autoMap(stdId, null, { maxResults: 200 });
}
```

## ?? Troubleshooting

### No Matches Found?
```javascript
// Lower the confidence threshold
await app.findMatches(1, 5, 0.5);

// Enable all matching strategies
await app.autoMap(1, 5, {
    minConfidence: 0.5,
    useExactMatch: true,
    useNameMatch: true,
    useFuzzyMatch: true,
    useDescriptionMatch: true,
    usePartialMatch: true,
    useKeywordMatch: true
});
```

### Too Many Low-Quality Matches?
```javascript
// Increase confidence threshold
await app.autoMap(1, 5, {
    minConfidence: 0.9,
    autoCreateThreshold: 0.95
});

// Use more selective strategies
await app.autoMap(1, 5, {
    useExactMatch: true,
    useNameMatch: true,
    useFuzzyMatch: false,  // Disable fuzzy
    useKeywordMatch: false  // Disable keyword
});
```

## ?? Expected Results

Based on your current data (7 standards, 3,799 codes):

| Standard Pair | Expected Matches | Auto-Created (90%+) |
|---------------|------------------|---------------------|
| NS 3451 ? IFC 4.3 | ~200 | ~150 |
| NS 3420 ? NS 3457-8 | ~300 | ~250 |
| IEC 81346-2 ? ISO 16739 | ~400 | ~300 |
| All Pairs | ~1,500 | ~800 |

Total estimated auto-mappings: **800-1,200 crosswalks**

## ?? Summary

The auto-matching system will:
- ? Save hours of manual mapping work
- ? Find relationships you might miss
- ? Provide confidence scores for transparency
- ? Allow review before committing
- ? Handle complex multi-standard scenarios

Start with high-confidence auto-mapping, then progressively review and add medium-confidence matches!
