using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace ClassMap.Services.EmailService
{
    public class EmailSettings
    {
        public string SmtpHost { get; set; } = string.Empty;
        public int SmtpPort { get; set; } = 587;
        public string SmtpUser { get; set; } = string.Empty;
        public string SmtpPassword { get; set; } = string.Empty;
        public string SenderEmail { get; set; } = string.Empty;
        public string SenderName { get; set; } = "ClassMap";
        public bool UseSsl { get; set; } = true;
        public bool Enabled { get; set; }
    }

    public class EmailService : IEmailService
    {
        private readonly EmailSettings _settings;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly ILogger<EmailService> _logger;

        public bool IsEnabled => _settings.Enabled;

        public EmailService(
            IConfiguration configuration,
            IHttpContextAccessor httpContextAccessor,
            ILogger<EmailService> logger)
        {
            _settings = new EmailSettings();
            configuration.GetSection("EmailSettings").Bind(_settings);
            _httpContextAccessor = httpContextAccessor;
            _logger = logger;
        }

        public async Task<bool> SendInviteEmailAsync(string toEmail, string role, string inviteToken)
        {
            if (!_settings.Enabled)
            {
                _logger.LogWarning("Email sending is disabled. Configure EmailSettings in appsettings.json.");
                return false;
            }

            try
            {
                var baseUrl = GetBaseUrl();
                var inviteUrl = $"{baseUrl}/app?invite={inviteToken}";

                var message = new MimeMessage();
                message.From.Add(new MailboxAddress(_settings.SenderName, _settings.SenderEmail));
                message.To.Add(MailboxAddress.Parse(toEmail));
                message.Subject = $"You've been invited to ClassMap";

                var bodyBuilder = new BodyBuilder
                {
                    HtmlBody = BuildInviteHtml(toEmail, role, inviteUrl),
                    TextBody = BuildInviteText(toEmail, role, inviteUrl)
                };

                message.Body = bodyBuilder.ToMessageBody();

                using var client = new SmtpClient();
                var secureSocketOptions = _settings.UseSsl
                    ? SecureSocketOptions.StartTls
                    : SecureSocketOptions.Auto;

                await client.ConnectAsync(_settings.SmtpHost, _settings.SmtpPort, secureSocketOptions);

                if (!string.IsNullOrEmpty(_settings.SmtpUser))
                {
                    await client.AuthenticateAsync(_settings.SmtpUser, _settings.SmtpPassword);
                }

                await client.SendAsync(message);
                await client.DisconnectAsync(true);

                _logger.LogInformation("Invite email sent to {Email}", toEmail);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send invite email to {Email}", toEmail);
                return false;
            }
        }

        private string GetBaseUrl()
        {
            var request = _httpContextAccessor.HttpContext?.Request;
            if (request != null)
            {
                return $"{request.Scheme}://{request.Host}";
            }
            return "https://localhost";
        }

        private static string BuildInviteHtml(string email, string role, string inviteUrl)
        {
            return $"""
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                </head>
                <body style="margin:0; padding:0; background-color:#f1f5f9; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                    <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
                        <tr>
                            <td align="center">
                                <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 4px 6px rgba(0,0,0,0.07);">
                                    <tr>
                                        <td style="background:linear-gradient(135deg, #1e3a5f, #2563eb); padding:32px 40px; text-align:center;">
                                            <h1 style="margin:0; color:#ffffff; font-size:24px; font-weight:700;">ClassMap</h1>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:40px;">
                                            <h2 style="margin:0 0 16px; color:#1e293b; font-size:20px;">You're invited!</h2>
                                            <p style="margin:0 0 12px; color:#475569; font-size:15px; line-height:1.6;">
                                                You've been invited to join <strong>ClassMap</strong> as a <strong>{role}</strong>.
                                            </p>
                                            <p style="margin:0 0 28px; color:#475569; font-size:15px; line-height:1.6;">
                                                Click the button below to create your account. This invitation expires in 7 days.
                                            </p>
                                            <table cellpadding="0" cellspacing="0" style="margin:0 auto 28px;">
                                                <tr>
                                                    <td style="background:#2563eb; border-radius:8px;">
                                                        <a href="{inviteUrl}" style="display:inline-block; padding:14px 32px; color:#ffffff; text-decoration:none; font-size:15px; font-weight:600;">
                                                            Accept Invitation
                                                        </a>
                                                    </td>
                                                </tr>
                                            </table>
                                            <p style="margin:0 0 8px; color:#94a3b8; font-size:13px;">
                                                If the button doesn't work, copy and paste this link into your browser:
                                            </p>
                                            <p style="margin:0; color:#2563eb; font-size:13px; word-break:break-all;">
                                                {inviteUrl}
                                            </p>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="background:#f8fafc; padding:20px 40px; border-top:1px solid #e2e8f0;">
                                            <p style="margin:0; color:#94a3b8; font-size:12px; text-align:center;">
                                                This invitation was sent to {email}. If you didn't expect this, you can ignore it.
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>
                </body>
                </html>
                """;
        }

        private static string BuildInviteText(string email, string role, string inviteUrl)
        {
            return $"""
                You've been invited to ClassMap!

                You've been invited to join ClassMap as a {role}.

                Click the link below to create your account:
                {inviteUrl}

                This invitation expires in 7 days.

                This invitation was sent to {email}. If you didn't expect this, you can ignore it.
                """;
        }
    }
}
