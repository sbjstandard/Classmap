using ClassMap.Models;

public interface IAuthService
{
    Task<ServiceResponse<int>> Register(User user, string password);
    Task<bool> UserExists(string email);
    Task<ServiceResponse<TokenDto>> Login(string email, string password);
    Task<ServiceResponse<bool>> ChangePassword(int userId, string newPassword);
    Task<ServiceResponse<bool>> Logout(int userId);
    int GetUserId();
    string GetUserEmail();
    Task<User> GetUserByEmail(string email);
    Task<ServiceResponse<TokenDto>> SetRefreshToken(string refreshToken);
}

