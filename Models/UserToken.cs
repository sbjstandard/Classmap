// Models/UserToken.cs
using System;

namespace ClassMap.Models
{
    public class UserToken
    {
        public int Id { get; set; }
        required public string AccessToken { get; set; }
        public DateTime AccessTokenExpiration { get; set; }
        public int UserId { get; set; }
        public User User { get; set; }
        public string RefreshToken { get; set; }
        public DateTime RefreshTokenExpiration { get; set; }
    }
}


