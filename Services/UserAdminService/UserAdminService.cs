using ClassMap.Models;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;

namespace ClassMap.Services.UserAdminService
{
    public class UserAdminService : IUserAdminService
    {
        private readonly ClassificationMappingContext _context;

        public UserAdminService(ClassificationMappingContext context)
        {
            _context = context;
        }

        public async Task<ServiceResponse<List<UserAdminDto>>> GetAllUsers()
        {
            var users = await _context.Users
                .OrderByDescending(u => u.DateCreated)
                .Select(u => new UserAdminDto
                {
                    Id = u.Id,
                    Email = u.Email,
                    Role = u.Role,
                    DateCreated = u.DateCreated,
                    LockoutEnabled = u.LockoutEnabled,
                    LockoutEnd = u.LockoutEnd,
                    AccessFailedCount = u.AccessFailedCount,
                    EmailConfirmed = u.EmailConfirmed
                })
                .ToListAsync();

            return new ServiceResponse<List<UserAdminDto>> { Data = users };
        }

        public async Task<ServiceResponse<UserAdminDto>> GetUserById(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                return new ServiceResponse<UserAdminDto>
                {
                    Success = false,
                    Message = "User not found."
                };
            }

            return new ServiceResponse<UserAdminDto>
            {
                Data = new UserAdminDto
                {
                    Id = user.Id,
                    Email = user.Email,
                    Role = user.Role,
                    DateCreated = user.DateCreated,
                    LockoutEnabled = user.LockoutEnabled,
                    LockoutEnd = user.LockoutEnd,
                    AccessFailedCount = user.AccessFailedCount,
                    EmailConfirmed = user.EmailConfirmed
                }
            };
        }

        public async Task<ServiceResponse<bool>> UpdateUserRole(int id, string role)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                return new ServiceResponse<bool>
                {
                    Success = false,
                    Message = "User not found."
                };
            }

            var validRoles = new[] { "Admin", "Customer" };
            if (!validRoles.Contains(role))
            {
                return new ServiceResponse<bool>
                {
                    Success = false,
                    Message = $"Invalid role. Valid roles: {string.Join(", ", validRoles)}"
                };
            }

            user.Role = role;
            await _context.SaveChangesAsync();

            return new ServiceResponse<bool> { Data = true, Message = $"Role updated to {role}." };
        }

        public async Task<ServiceResponse<bool>> DeleteUser(int id)
        {
            var user = await _context.Users.Include(u => u.UserTokens).FirstOrDefaultAsync(u => u.Id == id);
            if (user == null)
            {
                return new ServiceResponse<bool>
                {
                    Success = false,
                    Message = "User not found."
                };
            }

            _context.UserTokens.RemoveRange(user.UserTokens);
            _context.Users.Remove(user);
            await _context.SaveChangesAsync();

            return new ServiceResponse<bool> { Data = true, Message = "User deleted." };
        }

        public async Task<ServiceResponse<bool>> ToggleLockout(int id, bool locked)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                return new ServiceResponse<bool>
                {
                    Success = false,
                    Message = "User not found."
                };
            }

            user.LockoutEnabled = locked;
            user.LockoutEnd = locked ? DateTime.UtcNow.AddYears(100) : null;
            user.AccessFailedCount = locked ? user.AccessFailedCount : 0;
            await _context.SaveChangesAsync();

            return new ServiceResponse<bool>
            {
                Data = true,
                Message = locked ? "User account locked." : "User account unlocked."
            };
        }

        public async Task<ServiceResponse<bool>> ResetPassword(int id, string newPassword)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                return new ServiceResponse<bool>
                {
                    Success = false,
                    Message = "User not found."
                };
            }

            if (string.IsNullOrEmpty(newPassword) || newPassword.Length < 6)
            {
                return new ServiceResponse<bool>
                {
                    Success = false,
                    Message = "Password must be at least 6 characters."
                };
            }

            using var hmac = new HMACSHA512();
            user.PasswordSalt = hmac.Key;
            user.PasswordHash = hmac.ComputeHash(System.Text.Encoding.UTF8.GetBytes(newPassword));

            await _context.SaveChangesAsync();

            return new ServiceResponse<bool> { Data = true, Message = "Password has been reset." };
        }

        public async Task<ServiceResponse<InviteTokenDto>> CreateInvite(string email, string role, int createdByUserId)
        {
            if (string.IsNullOrWhiteSpace(email))
            {
                return new ServiceResponse<InviteTokenDto>
                {
                    Success = false,
                    Message = "Email is required."
                };
            }

            var validRoles = new[] { "Admin", "Customer" };
            if (!validRoles.Contains(role))
                role = "Customer";

            if (await _context.Users.AnyAsync(u => u.Email.ToLower() == email.ToLower()))
            {
                return new ServiceResponse<InviteTokenDto>
                {
                    Success = false,
                    Message = "A user with this email already exists."
                };
            }

            var existing = await _context.InviteTokens
                .FirstOrDefaultAsync(t => t.Email.ToLower() == email.ToLower() && !t.IsUsed && t.ExpiresAt > DateTime.UtcNow);
            if (existing != null)
            {
                return new ServiceResponse<InviteTokenDto>
                {
                    Success = false,
                    Message = "An active invite for this email already exists."
                };
            }

            var tokenBytes = new byte[32];
            using var rng = RandomNumberGenerator.Create();
            rng.GetBytes(tokenBytes);
            var token = Convert.ToBase64String(tokenBytes)
                .Replace("+", "-").Replace("/", "_").TrimEnd('=');

            var invite = new InviteToken
            {
                Token = token,
                Email = email,
                Role = role,
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddDays(7),
                IsUsed = false,
                CreatedByUserId = createdByUserId
            };

            _context.InviteTokens.Add(invite);
            await _context.SaveChangesAsync();

            return new ServiceResponse<InviteTokenDto>
            {
                Data = new InviteTokenDto
                {
                    Id = invite.Id,
                    Token = invite.Token,
                    Email = invite.Email,
                    Role = invite.Role,
                    CreatedAt = invite.CreatedAt,
                    ExpiresAt = invite.ExpiresAt,
                    IsUsed = invite.IsUsed
                },
                Message = "Invite created successfully."
            };
        }

        public async Task<ServiceResponse<List<InviteTokenDto>>> GetAllInvites()
        {
            var invites = await _context.InviteTokens
                .OrderByDescending(t => t.CreatedAt)
                .Select(t => new InviteTokenDto
                {
                    Id = t.Id,
                    Token = t.Token,
                    Email = t.Email,
                    Role = t.Role,
                    CreatedAt = t.CreatedAt,
                    ExpiresAt = t.ExpiresAt,
                    IsUsed = t.IsUsed,
                    UsedAt = t.UsedAt
                })
                .ToListAsync();

            return new ServiceResponse<List<InviteTokenDto>> { Data = invites };
        }

        public async Task<ServiceResponse<bool>> RevokeInvite(int id)
        {
            var invite = await _context.InviteTokens.FindAsync(id);
            if (invite == null)
            {
                return new ServiceResponse<bool> { Success = false, Message = "Invite not found." };
            }

            _context.InviteTokens.Remove(invite);
            await _context.SaveChangesAsync();

            return new ServiceResponse<bool> { Data = true, Message = "Invite revoked." };
        }

        public async Task<ServiceResponse<InviteToken>> ValidateInviteToken(string token)
        {
            if (string.IsNullOrWhiteSpace(token))
            {
                return new ServiceResponse<InviteToken> { Success = false, Message = "Invalid invite token." };
            }

            var invite = await _context.InviteTokens
                .FirstOrDefaultAsync(t => t.Token == token);

            if (invite == null)
                return new ServiceResponse<InviteToken> { Success = false, Message = "Invalid invite token." };

            if (invite.IsUsed)
                return new ServiceResponse<InviteToken> { Success = false, Message = "This invite has already been used." };

            if (invite.ExpiresAt < DateTime.UtcNow)
                return new ServiceResponse<InviteToken> { Success = false, Message = "This invite has expired." };

            return new ServiceResponse<InviteToken> { Data = invite };
        }

        public async Task MarkInviteUsed(string token)
        {
            var invite = await _context.InviteTokens
                .FirstOrDefaultAsync(t => t.Token == token);

            if (invite != null)
            {
                invite.IsUsed = true;
                invite.UsedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
        }
    }
}
