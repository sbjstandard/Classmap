namespace ClassMap.Services.EmailService
{
    public interface IEmailService
    {
        Task<bool> SendInviteEmailAsync(string toEmail, string role, string inviteToken);
        bool IsEnabled { get; }
    }
}
