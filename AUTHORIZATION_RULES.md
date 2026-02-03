# ?? Role-Based Authorization Implementation

## Overview
ClassMap uses role-based authorization with two main roles:
- **Admin**: Full access to all features (create, read, update, delete)
- **Customer**: Read-only access to data, can view and translate codes

---

## Authorization Rules by Controller

### ?? **General Access (All Authenticated Users)**

#### Read Operations (GET)
? **Allowed for: Admin + Customer**
- View Standards
- View Classification Codes
- View Crosswalks
- View Items
- Browse classifications
- Translate codes
- Map codes (view mappings)
- View dashboard stats

---

### ?? **Admin-Only Operations**

#### Create Operations (POST)
? **Admin Only**
- Add Standard
- Add Classification Code
- Add Crosswalk
- Add Item
- Bulk Import
- Create mappings

#### Update Operations (PUT/PATCH)
? **Admin Only**
- Edit Standard
- Edit Classification Code
- Edit Crosswalk
- Edit Item
- Update mappings

#### Delete Operations (DELETE)
? **Admin Only**
- Delete Standard
- Delete Classification Code
- Delete Crosswalk
- Delete Item
- Delete mappings

#### Admin Tools
? **Admin Only**
- Database Administration section
- Data Validation tools
- Bulk operations
- Export data
- Template downloads
- Data cleanup

---

## Controller Authorization Matrix

### StandardsController
```csharp
[Authorize] // All endpoints require authentication
public class StandardsController : ControllerBase
{
    [HttpGet] // Customer + Admin
    public async Task<IActionResult> GetStandards()
    
    [HttpGet("{id}")] // Customer + Admin
    public async Task<IActionResult> GetStandard(int id)
    
    [HttpPost, Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> PostStandard(Standard standard)
    
    [HttpPut("{id}"), Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> PutStandard(int id, Standard standard)
    
    [HttpDelete("{id}"), Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> DeleteStandard(int id)
}
```

### ClassificationCodesController
```csharp
[Authorize]
public class ClassificationCodesController : ControllerBase
{
    [HttpGet] // Customer + Admin
    public async Task<IActionResult> GetCodes()
    
    [HttpGet("{id}")] // Customer + Admin
    public async Task<IActionResult> GetCode(int id)
    
    [HttpGet("by-standard/{standardId}")] // Customer + Admin
    public async Task<IActionResult> GetByStandard(int standardId)
    
    [HttpPost, Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> PostCode(ClassificationCode code)
    
    [HttpPut("{id}"), Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> PutCode(int id, ClassificationCode code)
    
    [HttpDelete("{id}"), Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> DeleteCode(int id)
}
```

### CrosswalksController
```csharp
[Authorize]
public class CrosswalksController : ControllerBase
{
    [HttpGet] // Customer + Admin
    public async Task<IActionResult> GetCrosswalks()
    
    [HttpPost, Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> PostCrosswalk(Crosswalk crosswalk)
    
    [HttpPut("{id}"), Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> PutCrosswalk(int id, Crosswalk crosswalk)
    
    [HttpDelete("{id}"), Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> DeleteCrosswalk(int id)
}
```

### ItemsController
```csharp
[Authorize]
public class ItemsController : ControllerBase
{
    [HttpGet] // Customer + Admin
    public async Task<IActionResult> GetItems()
    
    [HttpGet("{id}/mappings")] // Customer + Admin
    public async Task<IActionResult> GetItemMappings(int id)
    
    [HttpPost, Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> PostItem(Item item)
    
    [HttpPut("{id}"), Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> PutItem(int id, Item item)
    
    [HttpDelete("{id}"), Authorize(Roles = "Admin")] // Admin only
    public async Task<IActionResult> DeleteItem(int id)
}
```

### ImportExportController
```csharp
[Authorize(Roles = "Admin")] // Entire controller is Admin-only
public class ImportExportController : ControllerBase
{
    [HttpPost("parse")] // Admin only
    public async Task<IActionResult> ParseFile(IFormFile file)
    
    [HttpPost("import")] // Admin only
    public async Task<IActionResult> Import([FromBody] ImportData data)
    
    [HttpGet("template/{type}")] // Admin only
    public IActionResult DownloadTemplate(string type)
    
    [HttpGet("export/codes")] // Admin only
    public async Task<IActionResult> ExportCodes()
    
    [HttpGet("export/crosswalks")] // Admin only
    public async Task<IActionResult> ExportCrosswalks()
}
```

### AdminController
```csharp
[Authorize(Roles = "Admin")] // Entire controller is Admin-only
public class AdminController : ControllerBase
{
    [HttpGet("validation/duplicates")]
    [HttpGet("validation/orphaned")]
    [HttpGet("validation/missing")]
    [HttpPost("validation/fix")]
    // All admin endpoints
}
```

---

## Frontend Authorization

### JavaScript Role Checking

```javascript
// In app.js
const app = {
    userRole: null,
    isAdmin: false,
    
    async checkUserRole() {
        try {
            const response = await this.api('Authorization/user-info');
            this.userRole = response.roles[0]; // Primary role
            this.isAdmin = response.isAdmin;
            this.updateUIForRole();
        } catch (error) {
            console.error('Error checking role:', error);
        }
    },
    
    updateUIForRole() {
        // Hide admin-only features from non-admin users
        if (!this.isAdmin) {
            this.hideAdminFeatures();
        }
    },
    
    hideAdminFeatures() {
        // Hide Database Admin menu item
        const adminNavItem = document.querySelector('[data-section="admin"]');
        if (adminNavItem) adminNavItem.style.display = 'none';
        
        // Hide all Add/Edit/Delete buttons
        document.querySelectorAll('.btn-primary:not(.btn-full)').forEach(btn => {
            if (btn.textContent.includes('Add') || 
                btn.textContent.includes('Edit') || 
                btn.textContent.includes('Delete')) {
                btn.style.display = 'none';
            }
        });
        
        // Hide Import/Export buttons
        document.querySelectorAll('button').forEach(btn => {
            if (btn.textContent.includes('Import') || 
                btn.textContent.includes('Export')) {
                btn.style.display = 'none';
            }
        });
        
        // Disable inline editing
        document.querySelectorAll('.editable-cell').forEach(cell => {
            cell.classList.remove('editable-cell');
        });
    }
};
```

### UI Elements Visibility

#### Admin-Only UI Elements
```html
<!-- Only show to admins -->
<nav class="sidebar-nav">
    <!-- ... other items ... -->
    
    <!-- Admin-only section -->
    <a href="#" class="nav-item" data-section="admin" data-admin-only>
        Database Admin
    </a>
</nav>

<!-- Add buttons - Admin only -->
<button class="btn btn-primary" data-admin-only>Add Standard</button>
<button class="btn btn-primary" data-admin-only>Add Code</button>

<!-- Edit/Delete buttons - Admin only -->
<button class="btn btn-sm btn-secondary" data-admin-only>Edit</button>
<button class="btn btn-sm btn-danger" data-admin-only>Delete</button>

<!-- Import/Export - Admin only -->
<button class="btn btn-secondary" data-admin-only>Import</button>
<button class="btn btn-secondary" data-admin-only>Export</button>
```

#### Customer (Read-Only) UI
```html
<!-- Available to all authenticated users -->
<nav>
    <a data-section="dashboard">Dashboard</a>
    <a data-section="browser">Classification Browser</a>
    <a data-section="translator">Translator</a>
    <a data-section="mapper">Code Mapper</a>
    <a data-section="items">Items (View Only)</a>
    <a data-section="codes">Codes (View Only)</a>
</nav>
```

---

## Authorization Flow

### 1. Login
```
User logs in
  ?
JWT token issued with role claim
  ?
Frontend stores token + role info
  ?
UI adjusts based on role
```

### 2. API Request
```
Frontend makes API call with JWT
  ?
Backend validates token
  ?
Backend checks role authorization
  ?
[Authorize(Roles = "Admin")] attribute
  ?
Success ? Return data
Fail ? 403 Forbidden
```

### 3. Frontend Handling
```javascript
async apiCall(endpoint) {
    const response = await fetch(endpoint, {
        headers: {
            'Authorization': `Bearer ${this.token}`
        }
    });
    
    if (response.status === 403) {
        this.showToast('Access denied. Admin privileges required.', 'error');
        return null;
    }
    
    return await response.json();
}
```

---

## Default User Roles

### First User (Automatic Admin)
```csharp
// In AuthController.cs Register method
public async Task<IActionResult> Register([FromBody] RegisterModel model)
{
    // Check if this is the first user
    var usersExist = await _context.Users.AnyAsync();
    var role = usersExist ? "Customer" : "Admin"; // First user becomes admin
    
    var user = new User
    {
        Email = model.Email,
        PasswordHash = HashPassword(model.Password),
        Role = role
    };
    
    _context.Users.Add(user);
    await _context.SaveChangesAsync();
}
```

### Assigning Roles
```sql
-- Manually promote a user to admin
UPDATE Users SET Role = 'Admin' WHERE Email = 'admin@example.com';

-- Demote to customer
UPDATE Users SET Role = 'Customer' WHERE Email = 'user@example.com';
```

---

## Testing Authorization

### Test as Customer
1. Register a new account (will be Customer role)
2. Login
3. Verify:
   - ? Can view standards, codes, crosswalks
   - ? Can use translator
   - ? Can browse classifications
   - ? Cannot see Admin menu
   - ? Cannot see Add/Edit/Delete buttons
   - ? Cannot import/export

### Test as Admin
1. Use first registered account (automatically Admin)
2. Login
3. Verify:
   - ? All Customer features work
   - ? Can see Admin menu
   - ? Can add/edit/delete records
   - ? Can import/export
   - ? Can access all admin tools

---

## Error Messages

### 401 Unauthorized
**Cause**: User not logged in  
**Message**: "Please log in to continue"  
**Action**: Redirect to login page

### 403 Forbidden
**Cause**: User doesn't have required role  
**Message**: "Access denied. This action requires admin privileges."  
**Action**: Show toast notification, don't navigate

### Frontend Validation
Before making API call:
```javascript
deleteRecord(id) {
    if (!this.isAdmin) {
        this.showToast('This action requires admin privileges', 'error');
        return;
    }
    
    // Proceed with API call
}
```

---

## Security Best Practices

### ? DO:
- Always validate roles on the backend
- Use `[Authorize(Roles = "Admin")]` attributes
- Hide UI elements from non-admins (UX improvement)
- Show clear error messages for forbidden actions
- Log authorization failures for security monitoring

### ? DON'T:
- Rely only on frontend role checking
- Expose admin endpoints without authorization
- Show cryptic error messages
- Allow role manipulation from frontend
- Store roles in localStorage (use JWT claims)

---

## Quick Reference

### Making an Endpoint Admin-Only
```csharp
[HttpPost]
[Authorize(Roles = "Admin")] // Add this line
public async Task<IActionResult> AdminOnlyEndpoint()
{
    // Your code here
}
```

### Hiding UI Element for Non-Admins
```javascript
// In app.js
if (!this.isAdmin) {
    document.getElementById('admin-button').style.display = 'none';
}
```

### Checking Role Before Action
```javascript
async performAdminAction() {
    if (!this.isAdmin) {
        this.showToast('Admin access required', 'error');
        return;
    }
    
    // Perform action
}
```

---

## Migration Path

If you have existing users without roles:

```sql
-- Set all existing users to Customer by default
UPDATE Users SET Role = 'Customer' WHERE Role IS NULL;

-- Promote specific users to Admin
UPDATE Users SET Role = 'Admin' WHERE Email IN (
    'admin1@example.com',
    'admin2@example.com'
);
```

---

**Next Steps:**
1. Review AUTHORIZATION_IMPLEMENTATION.md for code updates
2. Update all controllers with proper [Authorize] attributes
3. Update frontend to check user roles
4. Test with both Admin and Customer accounts
5. Document your specific access control needs
