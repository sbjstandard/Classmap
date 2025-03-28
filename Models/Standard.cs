namespace ClassMap.Models
{
    public class Standard
    {
        public byte StandardID { get; set; }
        public string StandardNumberUndated { get; set; }
        public string StandardNumberDated { get; set; }
        public string StandardName { get; set; }
        public DateTime? PublicationDate { get; set; }
        public byte? Version { get; set; }
        public string? Notes { get; set; }
    }
}
