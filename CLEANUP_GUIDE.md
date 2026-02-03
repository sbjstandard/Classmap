# Data Cleanup Guide

## ?? IMPORTANT: Backup First!
Before making any changes, backup your database:
```sql
SELECT * INTO Crosswalks_Backup FROM Crosswalks;
SELECT * INTO ClassificationCodes_Backup FROM ClassificationCodes;
```

## Quick Start

### Option 1: Using Browser Console (Easiest)

1. **Login to your ClassMap application**
2. **Open Developer Console** (F12)
3. **Run these commands:**

```javascript
// Check data quality
await app.checkDataQuality();

// Validate crosswalks and see issues
await app.validateCrosswalks();

// Dry run cleanup (shows what would be deleted)
await app.cleanupCrosswalks(true);

// Actually delete invalid crosswalks (CAUTION!)
await app.cleanupCrosswalks(false);
```

### Option 2: Using API Endpoints

Call these endpoints with your bearer token:

```http
# Get data quality summary
GET https://localhost:7201/api/Admin/data-quality

# Validate crosswalks
GET https://localhost:7201/api/Admin/validate/crosswalks

# Validate codes
GET https://localhost:7201/api/Admin/validate/codes

# Cleanup (dry run)
POST https://localhost:7201/api/Admin/cleanup/crosswalks?dryRun=true

# Cleanup (execute)
POST https://localhost:7201/api/Admin/cleanup/crosswalks?dryRun=false
```

### Option 3: Using SQL Scripts

Run the scripts in `Scripts/DataCleanup.sql` to:
- Find invalid data
- Review what will be deleted
- Manually clean up

## What Gets Fixed

### Invalid Crosswalks
The cleanup removes crosswalks that have:
1. **NULL SourceID or TargetID** - Incomplete references
2. **Non-existent codes** - Pointing to deleted/missing codes
3. **Mismatched standards** - Where code's standard doesn't match the crosswalk's declared system

### Example Issues Found
From your data:
- 2,439 invalid crosswalks (9.6%)
- Most common: NS 3457-8:2021 codes marked as "undefined"
- IFC codes with broken NS 3420:2024 mappings
- ISO 16739-1 orphaned records

## Step-by-Step Recommended Process

1. **Check Current State**
```javascript
await app.checkDataQuality();
```

2. **Review What Would Be Deleted**
```javascript
const report = await app.validateCrosswalks();
// Check report.invalidCrosswalks in console
```

3. **Dry Run Test**
```javascript
await app.cleanupCrosswalks(true);
// Shows count without deleting
```

4. **Backup Database** (via SQL Server Management Studio or script)

5. **Execute Cleanup**
```javascript
await app.cleanupCrosswalks(false);
```

6. **Verify Results**
```javascript
await app.checkDataQuality();
// Should now show 100% valid
```

## Understanding the Issues

### Why These Are Invalid

**Example 1: Undefined Code**
```
Crosswalk says: IFC ? "undefined" in NS 3420
Problem: No actual code exists with value "undefined"
Fix: Delete crosswalk
```

**Example 2: Standard Mismatch**
```
Crosswalk says: Map from Standard 1 to Standard 2
But: The TargetID code actually belongs to Standard 3
Fix: Delete crosswalk
```

**Example 3: Broken Reference**
```
Crosswalk says: SourceID = 12345
Problem: No code exists with ID 12345
Fix: Delete crosswalk
```

## After Cleanup

Your translation and browser features should work perfectly because:
- All crosswalks will point to valid codes
- All standards will match correctly
- No orphaned or broken references

## Rolling Back

If you need to restore data:
```sql
-- Delete current crosswalks
TRUNCATE TABLE Crosswalks;

-- Restore from backup
INSERT INTO Crosswalks SELECT * FROM Crosswalks_Backup;
```

## Support

If you see unexpected results, check:
1. Console logs for specific errors
2. The validation report to understand what's being deleted
3. SQL scripts to review data manually

## Preventing Future Issues

The backend now validates:
- StandardID must match in both Crosswalk and ClassificationCode
- SourceID and TargetID must exist
- Codes cannot be NULL or empty

These validations run automatically when creating/updating crosswalks.
