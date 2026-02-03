using ClassMap.Models;
using Microsoft.EntityFrameworkCore;

namespace ClassMap.Services;

public class DataValidationService
{
    private readonly ClassificationMappingContext _context;

    public DataValidationService(ClassificationMappingContext context)
    {
        _context = context;
    }

    public async Task<DataValidationReport> ValidateCrosswalksAsync()
    {
        var report = new DataValidationReport();
        var crosswalks = await _context.Crosswalks.ToListAsync();
        var codes = await _context.ClassificationCodes.ToListAsync();
        var codesDict = codes.ToDictionary(c => c.ClassificationCodeID, c => c);

        foreach (var crosswalk in crosswalks)
        {
            var issues = new List<string>();

            // Check if SourceID exists
            if (crosswalk.SourceID == null)
            {
                issues.Add("SourceID is null");
            }
            else if (!codesDict.ContainsKey(crosswalk.SourceID.Value))
            {
                issues.Add($"SourceID {crosswalk.SourceID} does not exist in ClassificationCodes");
            }
            else
            {
                // Check if source code's standard matches SourceSystem
                var sourceCode = codesDict[crosswalk.SourceID.Value];
                if (sourceCode.StandardID != crosswalk.SourceSystem)
                {
                    issues.Add($"SourceCode StandardID ({sourceCode.StandardID}) doesn't match SourceSystem ({crosswalk.SourceSystem})");
                }
            }

            // Check if TargetID exists
            if (crosswalk.TargetID == null)
            {
                issues.Add("TargetID is null");
            }
            else if (!codesDict.ContainsKey(crosswalk.TargetID.Value))
            {
                issues.Add($"TargetID {crosswalk.TargetID} does not exist in ClassificationCodes");
            }
            else
            {
                // Check if target code's standard matches TargetSystem
                var targetCode = codesDict[crosswalk.TargetID.Value];
                if (targetCode.StandardID != crosswalk.TargetSystem)
                {
                    issues.Add($"TargetCode StandardID ({targetCode.StandardID}) doesn't match TargetSystem ({crosswalk.TargetSystem})");
                }
            }

            if (issues.Any())
            {
                report.InvalidCrosswalks.Add(new InvalidCrosswalkInfo
                {
                    CrosswalkID = crosswalk.CrosswalkID,
                    SourceID = crosswalk.SourceID,
                    SourceSystem = crosswalk.SourceSystem,
                    TargetID = crosswalk.TargetID,
                    TargetSystem = crosswalk.TargetSystem,
                    Issues = issues
                });
            }
            else
            {
                report.ValidCount++;
            }
        }

        report.TotalCount = crosswalks.Count;
        report.InvalidCount = report.InvalidCrosswalks.Count;

        return report;
    }

    public async Task<int> CleanupInvalidCrosswalksAsync(bool dryRun = true)
    {
        var invalidCrosswalks = new List<Crosswalk>();
        var crosswalks = await _context.Crosswalks.ToListAsync();
        var codes = await _context.ClassificationCodes.ToListAsync();
        var codesDict = codes.ToDictionary(c => c.ClassificationCodeID, c => c);

        foreach (var crosswalk in crosswalks)
        {
            bool isInvalid = false;

            // Check for null references
            if (crosswalk.SourceID == null || crosswalk.TargetID == null)
            {
                isInvalid = true;
            }
            // Check for non-existent codes
            else if (!codesDict.ContainsKey(crosswalk.SourceID.Value) || !codesDict.ContainsKey(crosswalk.TargetID.Value))
            {
                isInvalid = true;
            }
            // Check for mismatched standards
            else
            {
                var sourceCode = codesDict[crosswalk.SourceID.Value];
                var targetCode = codesDict[crosswalk.TargetID.Value];
                
                if (sourceCode.StandardID != crosswalk.SourceSystem || targetCode.StandardID != crosswalk.TargetSystem)
                {
                    isInvalid = true;
                }
            }

            if (isInvalid)
            {
                invalidCrosswalks.Add(crosswalk);
            }
        }

        if (!dryRun)
        {
            _context.Crosswalks.RemoveRange(invalidCrosswalks);
            await _context.SaveChangesAsync();
        }

        return invalidCrosswalks.Count;
    }

    public async Task<CodeValidationReport> ValidateClassificationCodesAsync()
    {
        var report = new CodeValidationReport();
        var codes = await _context.ClassificationCodes.ToListAsync();
        var standards = await _context.Standards.ToListAsync();
        var standardIds = new HashSet<byte>(standards.Select(s => s.StandardID));

        foreach (var code in codes)
        {
            var issues = new List<string>();

            if (string.IsNullOrWhiteSpace(code.Code))
            {
                issues.Add("Code is empty or whitespace");
            }

            if (string.IsNullOrWhiteSpace(code.Name))
            {
                issues.Add("Name is empty or whitespace");
            }

            if (!standardIds.Contains(code.StandardID))
            {
                issues.Add($"StandardID {code.StandardID} does not exist");
            }

            if (code.Code?.ToLower() == "undefined" || code.Name?.ToLower() == "undefined")
            {
                issues.Add("Contains 'undefined' value");
            }

            if (issues.Any())
            {
                report.InvalidCodes.Add(new InvalidCodeInfo
                {
                    ClassificationCodeID = code.ClassificationCodeID,
                    StandardID = code.StandardID,
                    Code = code.Code,
                    Name = code.Name,
                    Issues = issues
                });
            }
            else
            {
                report.ValidCount++;
            }
        }

        report.TotalCount = codes.Count;
        report.InvalidCount = report.InvalidCodes.Count;

        return report;
    }
}

public class DataValidationReport
{
    public int TotalCount { get; set; }
    public int ValidCount { get; set; }
    public int InvalidCount { get; set; }
    public List<InvalidCrosswalkInfo> InvalidCrosswalks { get; set; } = new();
}

public class InvalidCrosswalkInfo
{
    public int CrosswalkID { get; set; }
    public int? SourceID { get; set; }
    public int SourceSystem { get; set; }
    public int? TargetID { get; set; }
    public int TargetSystem { get; set; }
    public List<string> Issues { get; set; } = new();
}

public class CodeValidationReport
{
    public int TotalCount { get; set; }
    public int ValidCount { get; set; }
    public int InvalidCount { get; set; }
    public List<InvalidCodeInfo> InvalidCodes { get; set; } = new();
}

public class InvalidCodeInfo
{
    public int ClassificationCodeID { get; set; }
    public int StandardID { get; set; }
    public string? Code { get; set; }
    public string? Name { get; set; }
    public List<string> Issues { get; set; } = new();
}
