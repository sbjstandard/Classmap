# ?? Authorization Quick Start

**Goal**: Restrict most ClassMap actions to admin users only.

---

## ?? Time Required: 2-2.5 hours

---

## ?? Three-Step Implementation

### Step 1: Database Setup (5 minutes)

```sql
-- Open SQL Server Management Studio
-- Connect to your ClassMap database
-- Run this script: Scripts/SetupAuthorization.sql
```

**What it does:**
- Adds `Role` column to Users table
- Sets first user as Admin
- Sets other users as Customer

**Verify:**
```sql
SELECT UserID, Email, Role FROM Users ORDER BY Role;
```

You should see:
- One Admin user (your account)
- All other users as Customer

---

### Step 2: Update Code (1.5 hours)

#### Option A: Manual Implementation
Follow **AUTHORIZATION_CHECKLIST.md** step-by-step.

#### Option B: Quick Reference
Use these key changes:

**Backend (Controllers):**
```csharp
// Add to every controller
[Authorize] // at class level

// Add to POST/PUT/DELETE methods
[Authorize(Roles = "Admin")]
public async Task<IActionResult> PostStandard(Standard standard)
```

**Frontend (app.js):**
```javascript
// Add properties
isAdmin: false,
userRole: null,

// Add after login
await this.checkUserRole();

// Add method
async checkUserRole() {
    const response = await this.api('Authorization/user-info');
    this.isAdmin = response.isAdmin;
    this.updateUIForRole();
}

// Add method
updateUIForRole() {
    if (!this.isAdmin) {
        // Hide admin features
        document.querySelector('[data-section="admin"]').style.display = 'none';
        // Hide add/edit/delete buttons
        document.querySelectorAll('.btn-primary').forEach(btn => {
            if (btn.textContent.includes('Add')) btn.style.display = 'none';
        });
    }
}
```

---

### Step 3: Test (30 minutes)

#### Test as Admin
1. Login with first account
2. Verify:
   - ? Can see "Database Admin" menu
   - ? Can see Add/Edit/Delete buttons
   - ? Can actually add/edit/delete records
   - ? Can import/export

#### Test as Customer
1. Register NEW account
2. Login
3. Verify:
   - ? Cannot see "Database Admin" menu
   - ? Cannot see Add/Edit/Delete buttons
   - ? API returns 403 if trying to POST/PUT/DELETE
   - ? CAN view all data
   - ? CAN use translator/browser/mapper

---

## ?? Troubleshooting

### Problem: All users are Customer
**Solution:** Run `Scripts/SetupAuthorization.sql`

### Problem: Customer can still access admin features
**Solution:** 
1. Check backend: `[Authorize(Roles = "Admin")]` on endpoints
2. Check frontend: `updateUIForRole()` is called after login

### Problem: Admin gets 403 errors
**Solution:** Check database
```sql
SELECT Email, Role FROM Users WHERE Email = 'your-email@example.com';
-- Should show Role = 'Admin'
```

---

## ?? Full Documentation

If you need more details:

1. **AUTHORIZATION_CHECKLIST.md** - Complete step-by-step guide
2. **AUTHORIZATION_IMPLEMENTATION.md** - All code changes with examples
3. **AUTHORIZATION_RULES.md** - What each role can do
4. **AUTHORIZATION_VISUAL_GUIDE.md** - Diagrams and flowcharts
5. **Scripts/SetupAuthorization.sql** - Database setup script

---

## ? Success Checklist

When done, verify:

- [ ] Database has Role column
- [ ] First user has Role = 'Admin'
- [ ] New users have Role = 'Customer'
- [ ] All POST/PUT/DELETE endpoints have `[Authorize(Roles = "Admin")]`
- [ ] Frontend checks `isAdmin` before actions
- [ ] Admin can see all features
- [ ] Customer cannot see admin features
- [ ] Customer gets 403 when trying admin actions
- [ ] Translator/Browser work for both roles

---

## ?? Quick Wins

### Promote user to Admin
```sql
UPDATE Users SET Role = 'Admin' WHERE Email = 'user@example.com';
```

### Check current roles
```sql
SELECT Email, Role, 
    CASE Role 
        WHEN 'Admin' THEN '?? ADMIN' 
        WHEN 'Customer' THEN '?? CUSTOMER' 
        ELSE '?? NO ROLE' 
    END AS Status
FROM Users;
```

### Test authorization in browser
```javascript
// In browser console after login
console.log('Is Admin:', app.isAdmin);
console.log('User Role:', app.userRole);
```

---

## ?? Start Now!

1. **Run database script** - 5 minutes
2. **Update backend** - 45 minutes
3. **Update frontend** - 45 minutes
4. **Test** - 30 minutes

**Total: ~2 hours**

Start with **AUTHORIZATION_CHECKLIST.md** for detailed guidance!

---

**Questions?**
- Authorization matrix: **AUTHORIZATION_RULES.md**
- Code examples: **AUTHORIZATION_IMPLEMENTATION.md**
- Visual guides: **AUTHORIZATION_VISUAL_GUIDE.md**

Good luck! ??
