using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClassMap0._1.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize] // All endpoints require authentication
    public class AuthorizationController : ControllerBase
    {
        /// <summary>
        /// Check if the current user is an admin
        /// </summary>
        [HttpGet("is-admin")]
        public IActionResult IsAdmin()
        {
            var isAdmin = User.IsInRole("Admin");
            return Ok(new { isAdmin });
        }

        /// <summary>
        /// Get current user info including roles
        /// </summary>
        [HttpGet("user-info")]
        public IActionResult GetUserInfo()
        {
            var email = User.Identity?.Name;
            var roles = User.Claims
                .Where(c => c.Type == "http://schemas.microsoft.com/ws/2008/06/identity/claims/role")
                .Select(c => c.Value)
                .ToList();

            return Ok(new
            {
                email,
                roles,
                isAdmin = roles.Contains("Admin"),
                isAuthenticated = User.Identity?.IsAuthenticated ?? false
            });
        }

        /// <summary>
        /// Test endpoint - Admin only
        /// </summary>
        [HttpGet("admin-test")]
        [Authorize(Roles = "Admin")]
        public IActionResult AdminTest()
        {
            return Ok(new { message = "You are an admin!" });
        }
    }
}
