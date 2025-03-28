namespace ClassMap.Models
{
    public class ApiKey
    {
        public int ApiKeyID { get; set; }
        public required string Key { get; set; }
        public required string Owner { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? ExpiresAt { get; set; }
    }
}
