namespace ClassMap.Models
{
    public class FailedLoginAttempt
    {
        public int Id { get; set; }
        public string? Email { get; set; }
        public DateTime Time { get; set; }
    }
}
