namespace ClassMap.Models
{
    public class ClassificationCodeMappingDTO
    {
        public required ClassificationCode SourceCode { get; set; }
        public required ClassificationCode TargetCode { get; set; }
    }
}
