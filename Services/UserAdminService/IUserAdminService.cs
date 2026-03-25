using ClassMap.Models;

namespace ClassMap.Services.UserAdminService
{
    public interface IUserAdminService
    {
        Task<ServiceResponse<List<UserAdminDto>>> GetAllUsers();
        Task<ServiceResponse<UserAdminDto>> GetUserById(int id);
        Task<ServiceResponse<bool>> UpdateUserRole(int id, string role);
        Task<ServiceResponse<bool>> DeleteUser(int id);
        Task<ServiceResponse<bool>> ToggleLockout(int id, bool locked);
        Task<ServiceResponse<bool>> ResetPassword(int id, string newPassword);
        Task<ServiceResponse<InviteTokenDto>> CreateInvite(string email, string role, int createdByUserId);
        Task<ServiceResponse<List<InviteTokenDto>>> GetAllInvites();
        Task<ServiceResponse<bool>> RevokeInvite(int id);
        Task<ServiceResponse<InviteToken>> ValidateInviteToken(string token);
        Task MarkInviteUsed(string token);
    }
}
