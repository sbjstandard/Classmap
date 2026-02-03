# ?? Authorization Implementation - Code Changes

This document contains all the code changes needed to implement admin-only access control.

---

## Step 1: Update JavaScript to Check User Role

### Update `wwwroot/js/app.js`

Add these properties and methods to the `app` object:

```javascript
// Add to app object properties (around line 3)
const app = {
    token: null,
    currentUser: null,
    userRole: null,        // NEW
    isAdmin: false,        // NEW
    standards: [],
    // ... rest of properties
```

```javascript
// Add this new method after checkAuth()
async checkUserRole() {
    if (!this.token) return;
    
    try {
        const response = await this.api('Authorization/user-info');
        this.userRole = response.roles && response.roles.length > 0 ? response.roles[0] : 'Customer';
        this.isAdmin = response.isAdmin || false;
        
        console.log('User role:', this.userRole, 'Is Admin:', this.isAdmin);
        
        // Update UI based on role
        this.updateUIForRole();
    } catch (error) {
        console.error('Error checking user role:', error);
        this.isAdmin = false;
        this.userRole = 'Customer';
    }
},
```

```javascript
// Add this new method after checkUserRole()
updateUIForRole() {
    if (!this.isAdmin) {
        // Hide admin-only navigation item
        const adminNav = document.querySelector('.nav-item[data-section="admin"]');
        if (adminNav) {
            adminNav.style.display = 'none';
        }
        
        // Hide all add buttons
        document.querySelectorAll('.btn-primary').forEach(btn => {
            const text = btn.textContent.toLowerCase();
            if (text.includes('add ') || text.includes('create')) {
                btn.style.display = 'none';
            }
        });
        
        // Remove edit/delete buttons from tables
        setTimeout(() => {
            document.querySelectorAll('.btn-secondary, .btn-danger').forEach(btn => {
                const text = btn.textContent.toLowerCase();
                if (text.includes('edit') || text.includes('delete')) {
                    btn.style.display = 'none';
                }
            });
        }, 500);
        
        // Hide import/export buttons
        document.querySelectorAll('button').forEach(btn => {
            const text = btn.textContent.toLowerCase();
            if (text.includes('import') || text.includes('export')) {
                btn.style.display = 'none';
            }
        });
    }
},
```

```javascript
// Update the showMainScreen method to call checkUserRole
async showMainScreen() {
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('main-screen').classList.add('active');
    document.getElementById('main-screen').classList.remove('hidden');
    document.getElementById('user-display').textContent = this.currentUser;

    // NEW: Check user role
    await this.checkUserRole();

    // Load initial data
    await this.loadStandards();
    this.loadDashboard();
},
```

```javascript
// Add admin check before destructive actions
async deleteItem(id) {
    // NEW: Check if user is admin
    if (!this.isAdmin) {
        this.showToast('This action requires admin privileges', 'error');
        return;
    }
    
    if (!confirm('Are you sure you want to delete this item?')) return;

    try {
        await this.api(`Items/${id}`, { method: 'DELETE' });
        this.showToast('Item deleted successfully', 'success');
        this.loadItems();
    } catch (error) {
        this.showToast('Error deleting item: ' + error.message, 'error');
    }
},

async deleteCode(id) {
    // NEW: Check if user is admin
    if (!this.isAdmin) {
        this.showToast('This action requires admin privileges', 'error');
        return;
    }
    
    if (!confirm('Are you sure you want to delete this code?')) return;

    try {
        await this.api(`ClassificationCodes/${id}`, { method: 'DELETE' });
        this.showToast('Code deleted successfully', 'success');
        this.loadClassificationCodes();
    } catch (error) {
        this.showToast('Error deleting code: ' + error.message, 'error');
    }
},

async deleteCrosswalk(id) {
    // NEW: Check if user is admin
    if (!this.isAdmin) {
        this.showToast('This action requires admin privileges', 'error');
        return;
    }
    
    if (!confirm('Are you sure you want to delete this crosswalk?')) return;

    try {
        await this.api(`Crosswalks/${id}`, { method: 'DELETE' });
        this.showToast('Crosswalk deleted successfully', 'success');
        this.loadCrosswalks();
    } catch (error) {
        this.showToast('Error deleting crosswalk: ' + error.message, 'error');
    }
},

async deleteStandard(id) {
    // NEW: Check if user is admin
    if (!this.isAdmin) {
        this.showToast('This action requires admin privileges', 'error');
        return;
    }
    
    if (!confirm('Are you sure you want to delete this standard?')) return;

    try {
        await this.api(`Standards/${id}`, { method: 'DELETE' });
        this.showToast('Standard deleted successfully', 'success');
        this.loadStandardsTable();
    } catch (error) {
        this.showToast('Error deleting standard: ' + error.message, 'error');
    }
},
```

```javascript
// Update showModal to check admin status
showModal(type, data = null) {
    // NEW: Check if user is admin for create/edit operations
    if (!data && !this.isAdmin) { // Creating new record
        this.showToast('This action requires admin privileges', 'error');
        return;
    }
    
    if (data && !this.isAdmin) { // Editing existing record
        this.showToast('This action requires admin privileges', 'error');
        return;
    }
    
    const modalOverlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    
    // ... rest of existing code
},
```

---

## Step 2: Update admin.js for Role Checking

### Update `wwwroot/js/admin.js`

```javascript
// Add at the beginning of admin object
const admin = {
    // ... existing properties
    
    // NEW: Check if user can access admin features
    checkAdminAccess() {
        if (!app.isAdmin) {
            app.showToast('Access denied. Admin privileges required.', 'error');
            app.showSection('dashboard');
            return false;
        }
        return true;
    },
```

```javascript
// Update all quick add functions to check admin status
async quickAddStandard() {
    if (!this.checkAdminAccess()) return; // NEW
    
    const html = `...`; // existing code
},

async quickAddCode() {
    if (!this.checkAdminAccess()) return; // NEW
    
    // existing code
},

async quickAddCrosswalk() {
    if (!this.checkAdminAccess()) return; // NEW
    
    // existing code
},
```

---

## Step 3: Update Backend Controllers

### Update `Controllers/ClassificationCodesController.cs`

```csharp
using Microsoft.AspNetCore.Authorization;
// ... other usings

[Route("api/[controller]")]
[ApiController]
[Authorize] // Require authentication for all endpoints
public class ClassificationCodesController : ControllerBase
{
    // GET: Read operations - Available to all authenticated users
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ClassificationCode>>> GetCodes()
    {
        // existing code
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ClassificationCode>> GetCode(int id)
    {
        // existing code
    }

    [HttpGet("by-standard/{standardId}")]
    public async Task<IActionResult> GetByStandard(int standardId)
    {
        // existing code
    }

    // POST: Create operations - ADMIN ONLY
    [HttpPost]
    [Authorize(Roles = "Admin")] // NEW: Admin only
    public async Task<ActionResult<ClassificationCode>> PostCode(ClassificationCode code)
    {
        // existing code
    }

    // PUT: Update operations - ADMIN ONLY
    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")] // NEW: Admin only
    public async Task<IActionResult> PutCode(int id, ClassificationCode code)
    {
        // existing code
    }

    // DELETE: Delete operations - ADMIN ONLY
    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")] // NEW: Admin only
    public async Task<IActionResult> DeleteCode(int id)
    {
        // existing code
    }
}
```

### Update `Controllers/StandardsController.cs`

```csharp
[Route("api/[controller]")]
[ApiController]
[Authorize] // All endpoints require authentication
public class StandardsController : ControllerBase
{
    // GET methods - Available to all authenticated users
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Standard>>> GetStandards()
    {
        // existing code
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Standard>> GetStandard(int id)
    {
        // existing code
    }

    // POST - ADMIN ONLY
    [HttpPost]
    [Authorize(Roles = "Admin")] // NEW
    public async Task<ActionResult<Standard>> PostStandard(Standard standard)
    {
        // existing code
    }

    // PUT - ADMIN ONLY
    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")] // NEW
    public async Task<IActionResult> PutStandard(int id, Standard standard)
    {
        // existing code
    }

    // DELETE - ADMIN ONLY
    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")] // NEW
    public async Task<IActionResult> DeleteStandard(int id)
    {
        // existing code
    }
}
```

### Update `Controllers/CrosswalksController.cs`

```csharp
[Route("api/[controller]")]
[ApiController]
[Authorize]
public class CrosswalksController : ControllerBase
{
    // GET - All authenticated users
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Crosswalk>>> GetCrosswalks()
    {
        // existing code
    }

    // POST - ADMIN ONLY
    [HttpPost]
    [Authorize(Roles = "Admin")] // NEW
    public async Task<ActionResult<Crosswalk>> PostCrosswalk(Crosswalk crosswalk)
    {
        // existing code
    }

    // PUT - ADMIN ONLY
    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")] // NEW
    public async Task<IActionResult> PutCrosswalk(int id, Crosswalk crosswalk)
    {
        // existing code
    }

    // DELETE - ADMIN ONLY
    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")] // NEW
    public async Task<IActionResult> DeleteCrosswalk(int id)
    {
        // existing code
    }
}
```

### Update `Controllers/ItemsController.cs`

```csharp
[Route("api/[controller]")]
[ApiController]
[Authorize]
public class ItemsController : ControllerBase
{
    // GET - All authenticated users
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Item>>> GetItems()
    {
        // existing code
    }

    [HttpGet("{id}/mappings")]
    public async Task<IActionResult> GetItemMappings(int id)
    {
        // existing code
    }

    // POST - ADMIN ONLY
    [HttpPost]
    [Authorize(Roles = "Admin")] // NEW
    public async Task<ActionResult<Item>> PostItem(Item item)
    {
        // existing code
    }

    // PUT - ADMIN ONLY
    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")] // NEW
    public async Task<IActionResult> PutItem(int id, Item item)
    {
        // existing code
    }

    // DELETE - ADMIN ONLY
    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")] // NEW
    public async Task<IActionResult> DeleteItem(int id)
    {
        // existing code
    }
}
```

### Make Entire Controllers Admin-Only

```csharp
// Controllers/ImportExportController.cs
[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Admin")] // NEW: Entire controller admin-only
public class ImportExportController : ControllerBase
{
    // All methods automatically require Admin role
}

// Controllers/AdminController.cs
[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Admin")] // NEW: Entire controller admin-only
public class AdminController : ControllerBase
{
    // All methods automatically require Admin role
}

// Controllers/MatchingController.cs (if auto-matching is admin-only)
[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Admin")] // NEW: If matching should be admin-only
public class MatchingController : ControllerBase
{
    // All methods automatically require Admin role
}
```

---

## Step 4: Update AuthController to Include Roles

### Update `Controllers/AuthController.cs`

```csharp
[HttpPost("login")]
public async Task<IActionResult> Login([FromBody] LoginModel model)
{
    var user = await _context.Users
        .FirstOrDefaultAsync(u => u.Email == model.Email);

    if (user == null || !VerifyPassword(model.Password, user.PasswordHash))
    {
        return Ok(new { success = false, message = "Invalid credentials" });
    }

    // NEW: Include role in token claims
    var claims = new[]
    {
        new Claim(ClaimTypes.Name, user.Email),
        new Claim(ClaimTypes.Role, user.Role ?? "Customer"), // NEW
        new Claim("userId", user.UserID.ToString())
    };

    var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]));
    var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

    var token = new JwtSecurityToken(
        issuer: _configuration["Jwt:Issuer"],
        audience: _configuration["Jwt:Audience"],
        claims: claims,
        expires: DateTime.Now.AddHours(24),
        signingCredentials: credentials
    );

    var tokenString = new JwtSecurityTokenHandler().WriteToken(token);

    return Ok(new
    {
        success = true,
        data = new
        {
            accessToken = tokenString,
            email = user.Email,
            role = user.Role ?? "Customer" // NEW: Return role to frontend
        }
    });
}

[HttpPost("register")]
public async Task<IActionResult> Register([FromBody] RegisterModel model)
{
    // Check if email exists
    if (await _context.Users.AnyAsync(u => u.Email == model.Email))
    {
        return Ok(new { success = false, message = "Email already exists" });
    }

    // NEW: First user becomes admin, others are customers
    var isFirstUser = !await _context.Users.AnyAsync();
    var role = isFirstUser ? "Admin" : "Customer";

    var user = new User
    {
        Email = model.Email,
        PasswordHash = HashPassword(model.Password),
        Role = role // NEW
    };

    _context.Users.Add(user);
    await _context.SaveChangesAsync();

    return Ok(new
    {
        success = true,
        message = $"Account created successfully as {role}",
        role = role // NEW: Let frontend know the role
    });
}
```

---

## Step 5: Update Database Schema

### Add Role Column to Users Table

```sql
-- Add Role column if it doesn't exist
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'Users') AND name = 'Role')
BEGIN
    ALTER TABLE Users ADD Role NVARCHAR(50) NULL;
END
GO

-- Set default role for existing users
UPDATE Users SET Role = 'Customer' WHERE Role IS NULL;
GO

-- Set first user as admin (adjust email as needed)
UPDATE TOP (1) Users SET Role = 'Admin';
GO

-- Or set specific user as admin
UPDATE Users SET Role = 'Admin' WHERE Email = 'your-admin@example.com';
GO
```

---

## Step 6: Update User Model

### Update `Models/User.cs`

```csharp
public class User
{
    public int UserID { get; set; }
    public string Email { get; set; }
    public string PasswordHash { get; set; }
    public string? Role { get; set; } // NEW: Add Role property
}
```

---

## Testing the Implementation

### Test as Customer (Read-Only)
1. Register a second account (will be Customer)
2. Login
3. Verify:
   - ? Can view all sections
   - ? Can use translator, browser, mapper
   - ? Database Admin menu hidden
   - ? Add buttons hidden
   - ? Edit/Delete buttons hidden
   - ? Import/Export hidden
   - ? POST/PUT/DELETE API calls return 403

### Test as Admin (Full Access)
1. Login with first account
2. Verify:
   - ? All features visible
   - ? Can create/edit/delete
   - ? Can access Database Admin
   - ? Can import/export
   - ? All API calls succeed

---

## Troubleshooting

### Issue: "Role claim not found"
**Solution**: Make sure JWT token includes role claim:
```csharp
new Claim(ClaimTypes.Role, user.Role ?? "Customer")
```

### Issue: "403 Forbidden on all requests"
**Solution**: Check that user has a role assigned in database

### Issue: "Admin menu still visible to customers"
**Solution**: Make sure `checkUserRole()` is called in `showMainScreen()`

### Issue: "Button hiding not working"
**Solution**: Check browser console for JavaScript errors, verify `isAdmin` is set correctly

---

## Summary of Changes

? **Frontend (JavaScript)**
- Added `userRole` and `isAdmin` properties
- Added `checkUserRole()` method
- Added `updateUIForRole()` to hide admin features
- Added admin checks before destructive actions
- Updated `showMainScreen()` to check roles

? **Backend (Controllers)**
- Added `[Authorize(Roles = "Admin")]` to POST/PUT/DELETE endpoints
- Made entire ImportExport and Admin controllers admin-only
- Updated AuthController to include roles in JWT

? **Database**
- Added Role column to Users table
- Set first user as Admin
- Default new users to Customer role

? **Models**
- Added Role property to User model

---

**Next**: Follow AUTHORIZATION_RULES.md for the complete authorization matrix and best practices.
