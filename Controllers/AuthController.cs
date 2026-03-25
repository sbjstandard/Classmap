using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ClassMap.Models;
using Microsoft.AspNetCore.Authorization;
using ClassMap.Services;
using ClassMap.Services.AuthService;
using System.Security.Claims;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly ClassMap.Services.UserAdminService.IUserAdminService _userAdminService;

    public AuthController(IAuthService authService, ClassMap.Services.UserAdminService.IUserAdminService userAdminService)
    {
        _authService = authService;
        _userAdminService = userAdminService;
    }

    [HttpPost("register")]
    public async Task<ActionResult<ServiceResponse<int>>> Register(UserRegister request)
    {
        var role = "Customer";

        if (!string.IsNullOrEmpty(request.InviteToken))
        {
            var validation = await _userAdminService.ValidateInviteToken(request.InviteToken);
            if (!validation.Success)
            {
                return BadRequest(new ServiceResponse<int> { Success = false, Message = validation.Message });
            }

            if (!validation.Data!.Email.Equals(request.Email, StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new ServiceResponse<int> { Success = false, Message = "Email does not match the invite." });
            }

            role = validation.Data.Role;
        }

        var response = await _authService.Register(
            new User
            {
                Email = request.Email,
                Role = role,
            },
            request.Password);

        if (!response.Success)
        {
            return BadRequest(response);
        }

        if (!string.IsNullOrEmpty(request.InviteToken))
        {
            await _userAdminService.MarkInviteUsed(request.InviteToken);
        }

        return Ok(response);
    }

    [HttpPost("login")]
    public async Task<ActionResult<ServiceResponse<TokenDto>>> Login(UserLogin request)
    {
        var response = await _authService.Login(request.Email, request.Password);
        if (!response.Success)
        {
            return BadRequest(response);
        }
        SetRefreshToken(response.Data);
        return Ok(response);
    }

    [HttpPost("change-password"), Authorize]
    public async Task<ActionResult<ServiceResponse<bool>>> ChangePassword([FromBody] string newPassword)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var response = await _authService.ChangePassword(int.Parse(userId), newPassword);

        if (!response.Success)
        {
            return BadRequest(response);
        }

        return Ok(response);
    }

    [HttpPost("refresh-token"), Authorize]
    public async Task<ActionResult<string>> RefreshToken()
    {
        var refreshToken = Request.Cookies["refreshToken"];
        var response = await _authService.SetRefreshToken(refreshToken);

        if (!response.Success)
        {
            return BadRequest(response);
        }
        SetRefreshToken(response.Data);

        return Ok(response);
    }

    private void SetRefreshToken(TokenDto tokenDto)
    {
        var cookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Expires = tokenDto.RefreshTokenExpiration
        };

        Response.Cookies.Append("refreshToken", tokenDto.RefreshToken, cookieOptions);
    }
}
