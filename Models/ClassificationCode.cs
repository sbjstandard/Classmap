namespace ClassMap.Models
{
    public class ClassificationCode
    {
        public short ClassificationCodeID { get; set; }
        public byte StandardID { get; set; }
        public required string Code { get; set; }
        public required string Name { get; set; }
        public string? Description { get; set; }
        public string? PurposeOfObject { get; set; }
        public string? ExamplesOfPurposeTerms { get; set; }
        public string? DefinitionOfObjectUnderClass { get; set; }
        public string? Examples { get; set; }
    }
}
