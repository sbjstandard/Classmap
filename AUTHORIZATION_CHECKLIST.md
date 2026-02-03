# ? Authorization Implementation Checklist

Use this checklist to implement admin-only access control step-by-step.

---

## Phase 1: Database & Models (15 minutes)

### Database Changes
- [ ] Run SQL to add Role column to Users table
- [ ] Set existing users to Customer role
- [ ] Set your admin email as Admin role
- [ ] Verify changes: `SELECT UserID, Email, Role FROM Users`

### Model Updates
- [ ] Open `Models/User.cs`
- [ ] Add `public string? Role { get; set; }` property
- [ ] Save file

---

## Phase 2: Backend Controllers (30 minutes)

### Create AuthorizationController
- [ ] Create new file `Controllers/AuthorizationController.cs`
- [ ] Copy code from AUTHORIZATION_IMPLEMENTATION.md
- [ ] Save file

### Update AuthController
- [ ] Open `Controllers/AuthController.cs`
- [ ] Update `Login()` to include role in JWT claims
- [ ] Update `Login()` to return role to frontend
- [ ] Update `Register()` to assign roles (first user = Admin)
- [ ] Save file

### Update ClassificationCodesController
- [ ] Open `Controllers/ClassificationCodesController.cs`
- [ ] Add `[Authorize]` at class level
- [ ] Add `[Authorize(Roles = "Admin")]` to POST method
- [ ] Add `[Authorize(Roles = "Admin")]` to PUT method
- [ ] Add `[Authorize(Roles = "Admin")]` to DELETE method
- [ ] Save file

### Update StandardsController
- [ ] Open `Controllers/StandardsController.cs`
- [ ] Verify `[Authorize]` at class level
- [ ] Add `[Authorize(Roles = "Admin")]` to POST method
- [ ] Add `[Authorize(Roles = "Admin")]` to PUT method
- [ ] Add `[Authorize(Roles = "Admin")]` to DELETE method
- [ ] Save file

### Update CrosswalksController
- [ ] Open `Controllers/CrosswalksController.cs`
- [ ] Add `[Authorize]` at class level
- [ ] Add `[Authorize(Roles = "Admin")]` to POST method
- [ ] Add `[Authorize(Roles = "Admin")]` to PUT method
- [ ] Add `[Authorize(Roles = "Admin")]` to DELETE method
- [ ] Save file

### Update ItemsController
- [ ] Open `Controllers/ItemsController.cs`
- [ ] Verify `[Authorize]` at class level
- [ ] Add `[Authorize(Roles = "Admin")]` to POST method
- [ ] Add `[Authorize(Roles = "Admin")]` to PUT method
- [ ] Add `[Authorize(Roles = "Admin")]` to DELETE method
- [ ] Save file

### Lock Down Admin Controllers
- [ ] Open `Controllers/ImportExportController.cs`
- [ ] Add `[Authorize(Roles = "Admin")]` at class level
- [ ] Save file

- [ ] Open `Controllers/AdminController.cs`
- [ ] Add `[Authorize(Roles = "Admin")]` at class level
- [ ] Save file

- [ ] If exists: `Controllers/MatchingController.cs`
- [ ] Add `[Authorize(Roles = "Admin")]` at class level (if matching should be admin-only)
- [ ] Save file

---

## Phase 3: Frontend JavaScript (45 minutes)

### Update app.js - Add Properties
- [ ] Open `wwwroot/js/app.js`
- [ ] Add `userRole: null` to app object (line ~3)
- [ ] Add `isAdmin: false` to app object (line ~4)
- [ ] Save file

### Update app.js - Add Methods
- [ ] Add `checkUserRole()` method after `checkAuth()`
- [ ] Add `updateUIForRole()` method after `checkUserRole()`
- [ ] Update `showMainScreen()` to call `await this.checkUserRole()`
- [ ] Save file

### Update app.js - Add Admin Checks
- [ ] Update `showModal()` to check admin status
- [ ] Update `deleteItem()` to check `this.isAdmin`
- [ ] Update `deleteCode()` to check `this.isAdmin`
- [ ] Update `deleteCrosswalk()` to check `this.isAdmin`
- [ ] Update `deleteStandard()` to check `this.isAdmin`
- [ ] Save file

### Update admin.js
- [ ] Open `wwwroot/js/admin.js`
- [ ] Add `checkAdminAccess()` method at beginning of admin object
- [ ] Update `quickAddStandard()` to call `checkAdminAccess()`
- [ ] Update `quickAddCode()` to call `checkAdminAccess()`
- [ ] Update `quickAddCrosswalk()` to call `checkAdminAccess()`
- [ ] Save file

---

## Phase 4: Testing (30 minutes)

### Build & Run
- [ ] Build solution: `dotnet build`
- [ ] Fix any compilation errors
- [ ] Run application: `dotnet run`
- [ ] Navigate to https://localhost:5001

### Test as Admin
- [ ] Logout if logged in
- [ ] Login with admin account (first registered user)
- [ ] Verify "Database Admin" menu appears
- [ ] Verify "Add" buttons visible
- [ ] Click "Add Standard" - should work
- [ ] Try to delete a record - should work
- [ ] Try to export data - should work

### Test as Customer
- [ ] Logout
- [ ] Register a NEW account (will be Customer role)
- [ ] Login with new account
- [ ] Verify "Database Admin" menu HIDDEN
- [ ] Verify "Add" buttons HIDDEN
- [ ] Verify "Edit/Delete" buttons HIDDEN
- [ ] Try accessing admin endpoint directly - should get error
- [ ] Try translator - SHOULD work
- [ ] Try browser - SHOULD work
- [ ] Try viewing data - SHOULD work

### Test API Directly
- [ ] Open ClassMap.http or Postman
- [ ] Login as Customer, copy token
- [ ] Try POST to `/api/Standards` - should get 403 Forbidden
- [ ] Try DELETE to `/api/ClassificationCodes/1` - should get 403
- [ ] Try GET to `/api/Standards` - should work (200 OK)
- [ ] Login as Admin, copy token
- [ ] Try POST to `/api/Standards` - should work (200/201)

---

## Phase 5: Verification (15 minutes)

### Database Verification
- [ ] Check Users table has Role column
- [ ] Verify admin user has Role = 'Admin'
- [ ] Verify customer user has Role = 'Customer'

### Backend Verification
- [ ] All POST endpoints have `[Authorize(Roles = "Admin")]`
- [ ] All PUT endpoints have `[Authorize(Roles = "Admin")]`
- [ ] All DELETE endpoints have `[Authorize(Roles = "Admin")]`
- [ ] ImportExport controller is admin-only
- [ ] Admin controller is admin-only
- [ ] AuthController includes role in JWT claims

### Frontend Verification
- [ ] `app.isAdmin` is set correctly after login
- [ ] Admin menu hidden for customers
- [ ] Add buttons hidden for customers
- [ ] Edit/Delete buttons hidden for customers
- [ ] Error messages show for unauthorized actions
- [ ] Customers can still view and translate data

---

## Phase 6: Documentation (10 minutes)

### Update README
- [ ] Document admin vs customer roles
- [ ] Explain how to promote users to admin
- [ ] List what features are admin-only

### Create Admin Guide
- [ ] Document: "How to make a user admin"
- [ ] Document: "How to test authorization"
- [ ] Document: "What customers can/cannot do"

---

## Common Issues & Solutions

### Issue: All buttons hidden even for admin
**Check:**
- [ ] Is `checkUserRole()` being called?
- [ ] Is `this.isAdmin` set to true?
- [ ] Check browser console for errors
- [ ] Verify JWT token includes role claim

**Fix:**
```javascript
console.log('Is Admin:', this.isAdmin);
console.log('User Role:', this.userRole);
```

### Issue: 403 Forbidden for admin
**Check:**
- [ ] Does user have Role = 'Admin' in database?
- [ ] Is role claim in JWT token?
- [ ] Is `[Authorize(Roles = "Admin")]` spelled correctly?

**Fix:**
```sql
UPDATE Users SET Role = 'Admin' WHERE Email = 'your-email@example.com';
```

### Issue: Customer can still access admin features
**Check:**
- [ ] Is `updateUIForRole()` being called?
- [ ] Are backend endpoints protected with `[Authorize(Roles = "Admin")]`?
- [ ] Check browser dev tools - are admin elements actually hidden?

**Fix:**
- Verify frontend code is checking `this.isAdmin`
- Verify backend has authorization attributes

---

## Estimated Time: 2-2.5 hours total

- ? Phase 1: 15 minutes
- ? Phase 2: 30 minutes
- ? Phase 3: 45 minutes
- ? Phase 4: 30 minutes
- ? Phase 5: 15 minutes
- ? Phase 6: 10 minutes

---

## Success Criteria

When implementation is complete:

? **Customer Users Can:**
- Login and view data
- Use translator
- Use browser
- Use code mapper
- View items/codes/crosswalks
- View dashboard

? **Customer Users Cannot:**
- Access Database Admin section
- Add/Edit/Delete any records
- Import/Export data
- See Add/Edit/Delete buttons
- Access admin API endpoints

? **Admin Users Can:**
- Everything customers can do, PLUS:
- Access Database Admin section
- Add/Edit/Delete all records
- Import/Export data
- Use bulk operations
- Run data validation
- Access all admin features

---

## Next Steps After Implementation

1. **Create Admin User Guide**
   - How to manage users
   - How to promote/demote users
   - How to monitor admin actions

2. **Add Audit Logging**
   - Log all admin actions
   - Track who made what changes
   - Monitor unauthorized access attempts

3. **Add More Roles** (Optional)
   - Editor: Can edit but not delete
   - Viewer: Read-only access
   - Manager: Admin of specific standards

4. **Add User Management UI**
   - Admin can manage users in the UI
   - Promote/demote users
   - Disable accounts
   - View user activity

---

**Ready to start?** Begin with Phase 1 (Database & Models) and work your way down the checklist!

?? **Reference Documents:**
- `AUTHORIZATION_IMPLEMENTATION.md` - Detailed code changes
- `AUTHORIZATION_RULES.md` - Authorization matrix and best practices
