namespace ClassMap.Models
{
    public class Crosswalk
    {
        public short CrosswalkID { get; set; }
        public short ItemID { get; set; }
        public byte SourceSystem { get; set; }
        public short? SourceID { get; set; }
        public byte TargetSystem { get; set; }
        public short? TargetID { get; set; }
        public string? RelationshipType { get; set; }
        public DateTime? AddedDate { get; set; }
        public string? Notes { get; set; }
    }
}
