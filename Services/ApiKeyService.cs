using ClassMap.Models;
using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;

namespace ClassMap.Services
{
    public class ApiKeyService
    {
        private readonly ClassificationMappingContext _context;

        public ApiKeyService(ClassificationMappingContext context)
        {
            _context = context;
        }

        public async Task<ApiKey> CreateApiKey(string owner, DateTime? expiresAt = null)
        {
            string? tempKey = null;

            using (var rng = RandomNumberGenerator.Create())
            {
                var key = new byte[32]; // 256 bits
                rng.GetBytes(key);
                tempKey = Convert.ToBase64String(key);
            }
            var apiKey = new ApiKey
            {
                Key = tempKey,
                Owner = owner,
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = expiresAt
            };

            _context.ApiKeys.Add(apiKey);
            await _context.SaveChangesAsync();

            return apiKey;
        }

        public async Task<bool> ValidateApiKey(string key)
        {
            var apiKey = await _context.ApiKeys.FirstOrDefaultAsync(k => k.Key == key);
            return apiKey != null && (apiKey.ExpiresAt == null || apiKey.ExpiresAt > DateTime.UtcNow);
        }
    }
}
