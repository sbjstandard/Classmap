// Services/AuthService.cs
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Threading.Tasks;
using ClassMap.Models;
using Microsoft.EntityFrameworkCore;
using System.Text;

namespace ClassMap.Services.AuthService
{
public class AuthService : IAuthService
    {
        private readonly ClassificationMappingContext _context;
        private readonly IConfiguration _configuration;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly double _tokenExpirationTime;

        // Update the constructor in AuthService.cs to use ClassificationMappingContext instead of DbContext
        public AuthService(ClassificationMappingContext context,
            IConfiguration configuration,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _configuration = configuration;
            _httpContextAccessor = httpContextAccessor;

            // Configure token expiration with a sensible default of 60 minutes
            _tokenExpirationTime = _configuration.GetValue<double>("Jwt:AccessTokenExpirationMinutes", 60);
        }

        public int GetUserId()
        {
            return int.Parse(_httpContextAccessor.HttpContext.User.FindFirstValue(ClaimTypes.NameIdentifier));
        }

        public string GetUserEmail()
        {
            return _httpContextAccessor.HttpContext.User.FindFirstValue(ClaimTypes.Name);
        }

        public async Task<ServiceResponse<TokenDto>> Login(string email, string password)
        {
            var response = new ServiceResponse<TokenDto>();

            // Validate user input
            if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(password) || email.Length > 500 || password.Length > 500)
            {
                response.Success = false;
                response.Message = "Invalid email or password.";
                return response;
            }

            var user = await _context.Users
                .FirstOrDefaultAsync(x => x.Email.ToLower().Equals(email.ToLower()));

            if (user == null)
            {
                // Record failed login attempt
                await RecordFailedLoginAttempt(email);

                response.Success = false;
                response.Message = "User not found.";
            }
            else if (!VerifyPasswordHash(password, user.PasswordHash, user.PasswordSalt))
            {
                // Record failed login attempt
                await RecordFailedLoginAttempt(email);

                // Check if account should be locked out
                if (user.AccessFailedCount > 3)//if user has failed to login 3 times, lock the account for 1 minutes
                {
                    response.Success = false;
                    response.Message = "Account locked for 1 minutes.";
                    user.LockoutEnabled = true;
                    user.LockoutEnd = DateTime.UtcNow.AddMinutes(1);
                    await _context.SaveChangesAsync();
                }
                else
                {
                    response.Success = false;
                    response.Message = "Wrong password.";
                }
            }
            else
            {
                user.AccessFailedCount = 0;
                user.LockoutEnabled = false;
                await _context.SaveChangesAsync();

                var tokenDto = await UpdateUserTokenInDb(user);

                // Reset access failed count and lockout status for user
                user.AccessFailedCount = 0;
                user.LockoutEnabled = false;
                await _context.SaveChangesAsync();

                // Return authentication token to client
                response.Success = true;
                response.Data = tokenDto;
            }

            return response;
        }
        private async Task<TokenDto> UpdateUserTokenInDb(User user)
        {
            // Create new authentication token for user
            var accessToken = CreateToken(user);
            var refreshToken = GenerateRefreshToken();
            var expirationTime = DateTime.UtcNow.AddMinutes(_tokenExpirationTime);

            // Save authentication token to database
            var userToken = new UserToken
            {
                UserId = user.Id,
                AccessToken = accessToken,
                AccessTokenExpiration = expirationTime,
                RefreshToken = refreshToken,
                RefreshTokenExpiration = expirationTime.AddDays(7)
            };

            await _context.UserTokens.AddAsync(userToken);
            await _context.SaveChangesAsync();

            TokenDto tokenDto = new TokenDto
            {
                AccessToken = accessToken,
                AccessTokenExpiration = expirationTime,
                RefreshToken = refreshToken,
                RefreshTokenExpiration = expirationTime.AddDays(7)
            };

            return tokenDto;
        }

        private async Task RecordFailedLoginAttempt(string email)
        {
            var failedLoginAttempt = new FailedLoginAttempt
            {
                Email = email,
                Time = DateTime.UtcNow
            };

            await _context.Set<FailedLoginAttempt>().AddAsync(failedLoginAttempt);
            await _context.SaveChangesAsync();
        }

        public async Task<ServiceResponse<int>> Register(User user, string password)
        {
            if (await UserExists(user.Email))
            {
                return new ServiceResponse<int>
                {
                    Success = false,
                    Message = "User already exists."
                };
            }

            CreatePasswordHash(password, out byte[] passwordHash, out byte[] passwordSalt);

            user.PasswordHash = passwordHash;
            user.PasswordSalt = passwordSalt;

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return new ServiceResponse<int> { Data = user.Id, Message = "Registration successful!" };
        }

        public async Task<bool> UserExists(string email)
        {
            if (await _context.Users.AnyAsync(user => user.Email.ToLower()
                 .Equals(email.ToLower())))
            {
                return true;
            }
            return false;
        }

        private void CreatePasswordHash(string password, out byte[] passwordHash, out byte[] passwordSalt)
        {
            using (var hmac = new HMACSHA512())
            {
                passwordSalt = hmac.Key;
                passwordHash = hmac
                    .ComputeHash(System.Text.Encoding.UTF8.GetBytes(password));
            }
        }

        private bool VerifyPasswordHash(string password, byte[] passwordHash, byte[] passwordSalt)
        {
            using (var hmac = new HMACSHA512(passwordSalt))
            {
                var computedHash =
                    hmac.ComputeHash(System.Text.Encoding.UTF8.GetBytes(password));
                return computedHash.SequenceEqual(passwordHash);
            }
        }

        private string CreateToken(User user)
        {
            List<Claim> claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.Email),
                new Claim(ClaimTypes.Role, user.Role)
            };

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(_configuration.GetValue<string>("Appsettings:Token")!));



            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha512Signature);

            var token = new JwtSecurityToken(
                    issuer: _configuration.GetValue<string>("Appsettings:Issuer"),
                    audience: _configuration.GetValue<string>("Appsettings:Audience"),
                    claims: claims,
                    expires: DateTime.Now.AddDays(1),
                    signingCredentials: creds
                    );

            var jwt = new JwtSecurityTokenHandler().WriteToken(token);

            return jwt;
        }
        public async Task<ServiceResponse<TokenDto?>> SetRefreshToken(string? refreshToken)
        {
            var response = new ServiceResponse<TokenDto?>();
            var email = GetUserEmail();

            if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(refreshToken))
            {
                response.Success = false;
                response.Message = "User not found";
                return response;
            }
            var user = await GetUserByEmail(email);
            UserToken userToken = null;

            try
            {
                userToken = await GetUserTokenByUserId(user.Id);
                await Console.Out.WriteLineAsync(userToken.RefreshToken);
                //userToken = user.UserTokens.LastOrDefault(x => x.RefreshToken.Equals(refreshToken));
            }
            catch (Exception ex)
            {
                TokenDto tokenDto1 = new()
                {
                    RefreshToken = refreshToken,
                    AccessToken = "",
                    AccessTokenExpiration = DateTime.Now.AddDays(1),
                    RefreshTokenExpiration = DateTime.Now.AddDays(1),
                };
                response.Data = tokenDto1;
                response.Message = ex.Message;
                return response;
            }


            if (refreshToken != userToken?.RefreshToken) //if refresh token is not valid
            {
                response.Success = false;
                response.Message = "Invalid Refresh Token.";
                return response;
            }
            else if (userToken.RefreshTokenExpiration < DateTime.UtcNow) //if refresh token is expired
            {
                response.Success = false;
                response.Message = "Token expired.";
                return response;
            }

            RemoveOldRefreshTokens(user);
            var tokenDto = await UpdateUserTokenInDb(user);

            response.Data = tokenDto;
            return response;

        }
        private string GenerateRefreshToken()
        {
            var randomNumber = new byte[64];
            using var rng = RandomNumberGenerator.Create();
            rng.GetBytes(randomNumber);

            return Convert.ToBase64String(randomNumber);
        }

        private void RemoveOldRefreshTokens(User user)
        {
            var oldTokens = _context.UserTokens
                .Where(x => x.UserId == user.Id && x.RefreshTokenExpiration < DateTime.UtcNow)
                .ToList();
            if (oldTokens.Any())
            {
                _context.UserTokens.RemoveRange(oldTokens);
                _context.SaveChanges();
            }
        }



        public async Task<ServiceResponse<bool>> ChangePassword(int userId, string newPassword)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                return new ServiceResponse<bool>
                {
                    Success = false,
                    Message = "User not found."
                };
            }

            CreatePasswordHash(newPassword, out byte[] passwordHash, out byte[] passwordSalt);

            user.PasswordHash = passwordHash;
            user.PasswordSalt = passwordSalt;

            await _context.SaveChangesAsync();

            return new ServiceResponse<bool> { Data = true, Message = "Password has been changed." };
        }

        public async Task<User> GetUserByEmail(string email)
        {
            return await _context.Users.FirstOrDefaultAsync(u => u.Email.Equals(email));
        }
        private async Task<UserToken> GetUserTokenByUserId(int userId)
        {
            var test = await _context.UserTokens.Where(u => u.UserId.Equals(userId)).ToListAsync();

            return await _context.UserTokens.Where(u => u.UserId.Equals(userId)).OrderBy(u => u.RefreshTokenExpiration).LastOrDefaultAsync();
            //return await _context.UserTokens.Where(u => u.Id.Equals(userId)).OrderByDescending(u => u.RefreshTokenExpiration).FirstOrDefaultAsync();
        }

        public async Task<ServiceResponse<bool>> Logout(int userId)
        {
            var response = new ServiceResponse<bool>();
            var user = await _context.Users.FirstOrDefaultAsync(x => x.Id.Equals(userId));

            if (user == null)
            {
                response.Success = false;
                response.Message = "User not found.";
                return response;
            }

            //find the token in the database where the user id matches the user id of the user that is trying to log out
            var token = await _context.UserTokens.FirstOrDefaultAsync(x => x.UserId.Equals(userId));

            if (token == null)
            {
                response.Success = false;
                response.Message = "Token not found.";
                return response;
            }

            //delete the token from the database
            _context.UserTokens.Remove(token);
            await _context.SaveChangesAsync();

            response.Success = true;
            response.Data = true;
            return response;

        }
    }
}
