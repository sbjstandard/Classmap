using ClassMap.Models;
using ClassMap.Services.EmailService;
using ClassMap.Services.UserAdminService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ClassMap.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")]
    public class UserAdminController : ControllerBase
    {
        private readonly IUserAdminService _userAdminService;
        private readonly IEmailService _emailService;

        public UserAdminController(IUserAdminService userAdminService, IEmailService emailService)
        {
            _userAdminService = userAdminService;
            _emailService = emailService;
        }

        [HttpGet]
        public async Task<ActionResult<ServiceResponse<List<UserAdminDto>>>> GetAllUsers()
        {
            var response = await _userAdminService.GetAllUsers();
            return Ok(response);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<ServiceResponse<UserAdminDto>>> GetUser(int id)
        {
            var response = await _userAdminService.GetUserById(id);
            if (!response.Success)
                return NotFound(response);
            return Ok(response);
        }

        [HttpPut("{id}/role")]
        public async Task<ActionResult<ServiceResponse<bool>>> UpdateRole(int id, [FromBody] UpdateRoleRequest request)
        {
            var response = await _userAdminService.UpdateUserRole(id, request.Role);
            if (!response.Success)
                return BadRequest(response);
            return Ok(response);
        }

        [HttpPut("{id}/lockout")]
        public async Task<ActionResult<ServiceResponse<bool>>> ToggleLockout(int id, [FromBody] ToggleLockoutRequest request)
        {
            var response = await _userAdminService.ToggleLockout(id, request.Locked);
            if (!response.Success)
                return BadRequest(response);
            return Ok(response);
        }

        [HttpPut("{id}/reset-password")]
        public async Task<ActionResult<ServiceResponse<bool>>> ResetPassword(int id, [FromBody] ResetPasswordRequest request)
        {
            var response = await _userAdminService.ResetPassword(id, request.NewPassword);
            if (!response.Success)
                return BadRequest(response);
            return Ok(response);
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult<ServiceResponse<bool>>> DeleteUser(int id)
        {
            var response = await _userAdminService.DeleteUser(id);
            if (!response.Success)
                return NotFound(response);
            return Ok(response);
        }

        [HttpPost("invites")]
        public async Task<ActionResult<ServiceResponse<InviteTokenDto>>> CreateInvite([FromBody] CreateInviteRequest request)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var response = await _userAdminService.CreateInvite(request.Email, request.Role, userId);
            if (!response.Success)
                return BadRequest(response);

            if (request.SendEmail && _emailService.IsEnabled)
            {
                var emailSent = await _emailService.SendInviteEmailAsync(
                    request.Email, request.Role, response.Data!.Token);
                response.Message = emailSent
                    ? "Invite created and email sent."
                    : "Invite created but email failed to send. You can copy the link manually.";
            }
            else if (request.SendEmail && !_emailService.IsEnabled)
            {
                response.Message = "Invite created. Email sending is not configured — copy the link manually.";
            }

            return Ok(response);
        }

        [HttpGet("invites")]
        public async Task<ActionResult<ServiceResponse<List<InviteTokenDto>>>> GetAllInvites()
        {
            var response = await _userAdminService.GetAllInvites();
            return Ok(response);
        }

        [HttpDelete("invites/{id}")]
        public async Task<ActionResult<ServiceResponse<bool>>> RevokeInvite(int id)
        {
            var response = await _userAdminService.RevokeInvite(id);
            if (!response.Success)
                return NotFound(response);
            return Ok(response);
        }

        [HttpGet("invites/validate/{token}")]
        [AllowAnonymous]
        public async Task<ActionResult<ServiceResponse<object>>> ValidateInvite(string token)
        {
            var response = await _userAdminService.ValidateInviteToken(token);
            if (!response.Success)
                return BadRequest(new ServiceResponse<object> { Success = false, Message = response.Message });
            return Ok(new ServiceResponse<object>
            {
                Data = new { email = response.Data!.Email, role = response.Data.Role }
            });
        }
    }

    public class UpdateRoleRequest
    {
        public string Role { get; set; } = string.Empty;
    }

    public class ToggleLockoutRequest
    {
        public bool Locked { get; set; }
    }

    public class ResetPasswordRequest
    {
        public string NewPassword { get; set; } = string.Empty;
    }

    public class CreateInviteRequest
    {
        public string Email { get; set; } = string.Empty;
        public string Role { get; set; } = "Customer";
        public bool SendEmail { get; set; }
    }
}
