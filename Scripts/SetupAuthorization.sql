-- ================================================================
-- Authorization Setup Script
-- Adds Role column and sets up initial admin user
-- ================================================================

USE [ClassMap]
GO

PRINT 'Starting authorization setup...'
GO

-- ================================================================
-- STEP 1: Add Role Column to Users Table
-- ================================================================

PRINT 'Adding Role column to Users table...'
GO

IF NOT EXISTS (
    SELECT * FROM sys.columns 
    WHERE object_id = OBJECT_ID(N'Users') AND name = 'Role'
)
BEGIN
    ALTER TABLE Users 
    ADD Role NVARCHAR(50) NULL;
    
    PRINT '? Role column added successfully'
END
ELSE
BEGIN
    PRINT '- Role column already exists'
END
GO

-- ================================================================
-- STEP 2: Set Default Roles for Existing Users
-- ================================================================

PRINT 'Setting default roles for existing users...'
GO

-- Set all NULL roles to Customer
UPDATE Users 
SET Role = 'Customer' 
WHERE Role IS NULL;

DECLARE @customersUpdated INT = @@ROWCOUNT;
PRINT '? Set ' + CAST(@customersUpdated AS NVARCHAR) + ' users to Customer role'
GO

-- ================================================================
-- STEP 3: Promote First User to Admin
-- ================================================================

PRINT 'Promoting first user to Admin...'
GO

-- Get the first user (by UserID)
DECLARE @firstUserId INT;
SELECT TOP 1 @firstUserId = UserID FROM Users ORDER BY UserID;

IF @firstUserId IS NOT NULL
BEGIN
    UPDATE Users 
    SET Role = 'Admin' 
    WHERE UserID = @firstUserId;
    
    DECLARE @adminEmail NVARCHAR(255);
    SELECT @adminEmail = Email FROM Users WHERE UserID = @firstUserId;
    
    PRINT '? Promoted user "' + @adminEmail + '" to Admin'
END
ELSE
BEGIN
    PRINT '? No users found in database'
END
GO

-- ================================================================
-- STEP 4: (Optional) Promote Specific Users to Admin
-- ================================================================

PRINT 'Checking for additional admin users to promote...'
GO

-- UNCOMMENT and UPDATE the email addresses below to promote specific users to admin
/*
DECLARE @adminEmails TABLE (Email NVARCHAR(255));

-- ADD YOUR ADMIN EMAIL ADDRESSES HERE
INSERT INTO @adminEmails VALUES ('admin@example.com');
INSERT INTO @adminEmails VALUES ('your-email@example.com');

UPDATE Users 
SET Role = 'Admin' 
WHERE Email IN (SELECT Email FROM @adminEmails);

PRINT '? Promoted ' + CAST(@@ROWCOUNT AS NVARCHAR) + ' additional users to Admin'
*/

PRINT '- No additional admin promotions configured (uncomment script to add)'
GO

-- ================================================================
-- STEP 5: Display Current User Roles
-- ================================================================

PRINT ''
PRINT '================================================================'
PRINT 'CURRENT USER ROLES:'
PRINT '================================================================'
GO

SELECT 
    UserID,
    Email,
    Role,
    CASE 
        WHEN Role = 'Admin' THEN '?? ADMIN'
        WHEN Role = 'Customer' THEN '?? CUSTOMER'
        ELSE '? NO ROLE'
    END AS [Status]
FROM Users
ORDER BY 
    CASE Role 
        WHEN 'Admin' THEN 1 
        WHEN 'Customer' THEN 2 
        ELSE 3 
    END,
    UserID;
GO

-- ================================================================
-- STEP 6: Verify Setup
-- ================================================================

PRINT ''
PRINT '================================================================'
PRINT 'SETUP VERIFICATION:'
PRINT '================================================================'
GO

DECLARE @totalUsers INT, @adminCount INT, @customerCount INT, @noRoleCount INT;

SELECT @totalUsers = COUNT(*) FROM Users;
SELECT @adminCount = COUNT(*) FROM Users WHERE Role = 'Admin';
SELECT @customerCount = COUNT(*) FROM Users WHERE Role = 'Customer';
SELECT @noRoleCount = COUNT(*) FROM Users WHERE Role IS NULL;

PRINT 'Total Users: ' + CAST(@totalUsers AS NVARCHAR);
PRINT 'Admins: ' + CAST(@adminCount AS NVARCHAR);
PRINT 'Customers: ' + CAST(@customerCount AS NVARCHAR);
PRINT 'No Role Assigned: ' + CAST(@noRoleCount AS NVARCHAR);
PRINT ''

IF @noRoleCount > 0
BEGIN
    PRINT '? WARNING: ' + CAST(@noRoleCount AS NVARCHAR) + ' user(s) without a role!'
    PRINT 'Run this script again to fix.'
END
ELSE
BEGIN
    PRINT '? All users have roles assigned'
END

IF @adminCount = 0
BEGIN
    PRINT '? WARNING: No admin users found!'
    PRINT 'You will not be able to access admin features.'
END
ELSE
BEGIN
    PRINT '? Admin user(s) configured'
END

PRINT ''
PRINT '================================================================'
PRINT 'SETUP COMPLETE!'
PRINT '================================================================'
PRINT ''
PRINT 'Next steps:'
PRINT '1. Build and run your application'
PRINT '2. Login with admin account'
PRINT '3. Verify admin features are accessible'
PRINT '4. Create test customer account'
PRINT '5. Verify customer features are restricted'
PRINT ''
GO

-- ================================================================
-- UTILITY QUERIES (Commented - Use as needed)
-- ================================================================

-- Check user roles
-- SELECT UserID, Email, Role FROM Users ORDER BY Role, UserID;

-- Promote a user to admin by email
-- UPDATE Users SET Role = 'Admin' WHERE Email = 'user@example.com';

-- Demote a user to customer
-- UPDATE Users SET Role = 'Customer' WHERE Email = 'user@example.com';

-- List all admins
-- SELECT UserID, Email FROM Users WHERE Role = 'Admin';

-- List all customers
-- SELECT UserID, Email FROM Users WHERE Role = 'Customer';

-- Count users by role
-- SELECT Role, COUNT(*) as Count FROM Users GROUP BY Role;
