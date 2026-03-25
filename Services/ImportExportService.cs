using ClassMap.Models;
using Microsoft.EntityFrameworkCore;
using System.Text;

namespace ClassMap.Services;

public class ImportExportService
{
    private readonly ClassificationMappingContext _context;

    public ImportExportService(ClassificationMappingContext context)
    {
        _context = context;
    }

    // Export classification codes to CSV
    public async Task<string> ExportCodesToCSV(int? standardId = null)
    {
        var query = _context.ClassificationCodes.AsQueryable();
        
        if (standardId.HasValue)
        {
            query = query.Where(c => c.StandardID == standardId.Value);
        }

        var codes = await query.OrderBy(c => c.StandardID).ThenBy(c => c.Code).ToListAsync();
        var standards = await _context.Standards.ToListAsync();
        var standardsDict = standards.ToDictionary(s => s.StandardID, s => s);

        var csv = new StringBuilder();
        csv.AppendLine("StandardID,StandardName,Code,Name,Description,PurposeOfObject,Examples");

        foreach (var code in codes)
        {
            var standardName = standardsDict.ContainsKey(code.StandardID) 
                ? standardsDict[code.StandardID].StandardName 
                : "";
            
            csv.AppendLine($"\"{code.StandardID}\"," +
                          $"\"{EscapeCsv(standardName)}\"," +
                          $"\"{EscapeCsv(code.Code)}\"," +
                          $"\"{EscapeCsv(code.Name)}\"," +
                          $"\"{EscapeCsv(code.Description)}\"," +
                          $"\"{EscapeCsv(code.PurposeOfObject)}\"," +
                          $"\"{EscapeCsv(code.Examples)}\"");
        }

        return csv.ToString();
    }

    // Export crosswalks to CSV
    public async Task<string> ExportCrosswalksToCSV()
    {
        var crosswalks = await _context.Crosswalks
            .OrderBy(c => c.CrosswalkID)
            .ToListAsync();

        var codes = await _context.ClassificationCodes.ToListAsync();
        var codesDict = codes.ToDictionary(c => c.ClassificationCodeID, c => c);
        
        var standards = await _context.Standards.ToListAsync();
        var standardsDict = standards.ToDictionary(s => s.StandardID, s => s);

        var csv = new StringBuilder();
        csv.AppendLine("CrosswalkID,ItemID,SourceStandard,SourceCode,SourceName,TargetStandard,TargetCode,TargetName,RelationshipType,Notes");

        foreach (var cw in crosswalks)
        {
            var sourceCode = cw.SourceID.HasValue && codesDict.ContainsKey(cw.SourceID.Value) 
                ? codesDict[cw.SourceID.Value] 
                : null;
            var targetCode = cw.TargetID.HasValue && codesDict.ContainsKey(cw.TargetID.Value) 
                ? codesDict[cw.TargetID.Value] 
                : null;
            
            var sourceStandardName = standardsDict.ContainsKey(cw.SourceSystem) 
                ? standardsDict[cw.SourceSystem].StandardNumberDated 
                : cw.SourceSystem.ToString();
            var targetStandardName = standardsDict.ContainsKey(cw.TargetSystem) 
                ? standardsDict[cw.TargetSystem].StandardNumberDated 
                : cw.TargetSystem.ToString();

            csv.AppendLine($"\"{cw.CrosswalkID}\"," +
                          $"\"{cw.ItemID}\"," +
                          $"\"{EscapeCsv(sourceStandardName)}\"," +
                          $"\"{EscapeCsv(sourceCode?.Code ?? "")}\"," +
                          $"\"{EscapeCsv(sourceCode?.Name ?? "")}\"," +
                          $"\"{EscapeCsv(targetStandardName)}\"," +
                          $"\"{EscapeCsv(targetCode?.Code ?? "")}\"," +
                          $"\"{EscapeCsv(targetCode?.Name ?? "")}\"," +
                          $"\"{EscapeCsv(cw.RelationshipType)}\"," +
                          $"\"{EscapeCsv(cw.Notes)}\"");
        }

        return csv.ToString();
    }

    // Import classification codes from CSV
    public async Task<ImportResult> ImportCodesFromCSV(string csvContent, int standardId)
    {
        var result = new ImportResult();
        var lines = csvContent.Split('\n', StringSplitOptions.RemoveEmptyEntries);
        
        if (lines.Length < 2)
        {
            result.Errors.Add("CSV file is empty or has no data rows");
            return result;
        }

        // Skip header
        for (int i = 1; i < lines.Length; i++)
        {
            try
            {
                var fields = ParseCsvLine(lines[i]);
                
                if (fields.Length < 3) // Need at least code and name
                {
                    result.Errors.Add($"Line {i + 1}: Insufficient fields");
                    continue;
                }

                var code = new ClassificationCode
                {
                    StandardID = (byte)standardId,
                    Code = fields[0].Trim(),
                    Name = fields[1].Trim(),
                    Description = fields.Length > 2 ? fields[2].Trim() : null,
                    PurposeOfObject = fields.Length > 3 ? fields[3].Trim() : null,
                    Examples = fields.Length > 4 ? fields[4].Trim() : null
                };

                if (string.IsNullOrWhiteSpace(code.Code) || string.IsNullOrWhiteSpace(code.Name))
                {
                    result.Errors.Add($"Line {i + 1}: Code and Name are required");
                    continue;
                }

                // Check for duplicates
                var exists = await _context.ClassificationCodes.AnyAsync(c => 
                    c.StandardID == standardId && c.Code == code.Code);

                if (exists)
                {
                    result.Skipped++;
                    continue;
                }

                _context.ClassificationCodes.Add(code);
                result.Imported++;
            }
            catch (Exception ex)
            {
                result.Errors.Add($"Line {i + 1}: {ex.Message}");
            }
        }

        if (result.Imported > 0)
        {
            await _context.SaveChangesAsync();
        }

        return result;
    }

    // Get mapping coverage statistics
    public async Task<MappingCoverageReport> GetMappingCoverage()
    {
        var report = new MappingCoverageReport();
        var standards = await _context.Standards.ToListAsync();
        var codes = await _context.ClassificationCodes.ToListAsync();
        var crosswalks = await _context.Crosswalks.ToListAsync();

        foreach (var standard in standards)
        {
            var standardCodes = codes.Where(c => c.StandardID == standard.StandardID).ToList();
            var totalCodes = standardCodes.Count;
            
            // Count codes with at least one mapping
            var mappedCodes = standardCodes.Count(code => 
                crosswalks.Any(cw => cw.SourceID == code.ClassificationCodeID || cw.TargetID == code.ClassificationCodeID)
            );

            report.StandardCoverage.Add(new StandardCoverage
            {
                StandardID = standard.StandardID,
                StandardName = standard.StandardNumberDated,
                TotalCodes = totalCodes,
                MappedCodes = mappedCodes,
                UnmappedCodes = totalCodes - mappedCodes,
                CoveragePercentage = totalCodes > 0 ? (double)mappedCodes / totalCodes * 100 : 0
            });
        }

        report.TotalCodes = codes.Count;
        report.TotalMappedCodes = codes.Count(code => 
            crosswalks.Any(cw => cw.SourceID == code.ClassificationCodeID || cw.TargetID == code.ClassificationCodeID)
        );
        report.TotalCrosswalks = crosswalks.Count;
        report.OverallCoverage = report.TotalCodes > 0 
            ? (double)report.TotalMappedCodes / report.TotalCodes * 100 
            : 0;

        return report;
    }

    // Import crosswalks from CSV
    // Expected columns: SourceStandardID, SourceCode, TargetStandardID, TargetCode, RelationshipType
    // ItemID defaults to 1 (generic) when not specified.
    public async Task<ImportResult> ImportCrosswalksFromCSV(string csvContent)
    {
        var result = new ImportResult();
        var lines = csvContent.Split('\n', StringSplitOptions.RemoveEmptyEntries);

        if (lines.Length < 2)
        {
            result.Errors.Add("CSV file is empty or has no data rows");
            return result;
        }

        // Load lookup data once
        var codes = await _context.ClassificationCodes.ToListAsync();
        var existingCrosswalks = await _context.Crosswalks
            .Where(c => c.SourceID != null && c.TargetID != null)
            .Select(c => new { c.SourceID, c.TargetID })
            .ToListAsync();
        var existingPairs = new HashSet<(short, short)>(
            existingCrosswalks
                .Where(c => c.SourceID.HasValue && c.TargetID.HasValue)
                .Select(c => (c.SourceID!.Value, c.TargetID!.Value)));

        // Skip header line
        for (int i = 1; i < lines.Length; i++)
        {
            try
            {
                var fields = ParseCsvLine(lines[i]);
                if (fields.Length < 4)
                {
                    result.Errors.Add($"Line {i + 1}: Need at least 4 columns (SourceStandardID, SourceCode, TargetStandardID, TargetCode)");
                    continue;
                }

                if (!byte.TryParse(fields[0].Trim(), out var srcStdId) ||
                    !byte.TryParse(fields[2].Trim(), out var tgtStdId))
                {
                    result.Errors.Add($"Line {i + 1}: SourceStandardID and TargetStandardID must be numeric bytes");
                    continue;
                }

                var srcCodeStr = fields[1].Trim();
                var tgtCodeStr = fields[3].Trim();

                if (string.IsNullOrWhiteSpace(srcCodeStr) || string.IsNullOrWhiteSpace(tgtCodeStr))
                {
                    result.Errors.Add($"Line {i + 1}: SourceCode and TargetCode are required");
                    continue;
                }

                var srcCode = codes.FirstOrDefault(c => c.StandardID == srcStdId && c.Code == srcCodeStr);
                var tgtCode = codes.FirstOrDefault(c => c.StandardID == tgtStdId && c.Code == tgtCodeStr);

                if (srcCode == null)
                {
                    result.Errors.Add($"Line {i + 1}: Source code '{srcCodeStr}' not found in standard {srcStdId}");
                    continue;
                }
                if (tgtCode == null)
                {
                    result.Errors.Add($"Line {i + 1}: Target code '{tgtCodeStr}' not found in standard {tgtStdId}");
                    continue;
                }

                var srcId = srcCode.ClassificationCodeID;
                var tgtId = tgtCode.ClassificationCodeID;

                if (existingPairs.Contains((srcId, tgtId)))
                {
                    result.Skipped++;
                    continue;
                }

                var relType = fields.Length > 4 ? fields[4].Trim() : null;

                _context.Crosswalks.Add(new Crosswalk
                {
                    ItemID = 1,
                    SourceSystem = srcStdId,
                    SourceID = srcId,
                    TargetSystem = tgtStdId,
                    TargetID = tgtId,
                    RelationshipType = string.IsNullOrWhiteSpace(relType) ? null : relType,
                    AddedDate = DateTime.UtcNow
                });
                existingPairs.Add((srcId, tgtId));
                result.Imported++;
            }
            catch (Exception ex)
            {
                result.Errors.Add($"Line {i + 1}: {ex.Message}");
            }
        }

        if (result.Imported > 0)
        {
            await _context.SaveChangesAsync();
        }

        return result;
    }

    private string EscapeCsv(string? value)
    {
        if (string.IsNullOrEmpty(value))
            return "";
        
        return value.Replace("\"", "\"\"");
    }

    private string[] ParseCsvLine(string line)
    {
        var fields = new List<string>();
        var currentField = new StringBuilder();
        bool inQuotes = false;

        for (int i = 0; i < line.Length; i++)
        {
            char c = line[i];

            if (c == '"')
            {
                if (inQuotes && i + 1 < line.Length && line[i + 1] == '"')
                {
                    currentField.Append('"');
                    i++; // Skip next quote
                }
                else
                {
                    inQuotes = !inQuotes;
                }
            }
            else if (c == ',' && !inQuotes)
            {
                fields.Add(currentField.ToString());
                currentField.Clear();
            }
            else
            {
                currentField.Append(c);
            }
        }

        fields.Add(currentField.ToString());
        return fields.ToArray();
    }
}

public class ImportResult
{
    public int Imported { get; set; }
    public int Skipped { get; set; }
    public List<string> Errors { get; set; } = new();
    public bool Success => Errors.Count == 0;
}

public class MappingCoverageReport
{
    public List<StandardCoverage> StandardCoverage { get; set; } = new();
    public int TotalCodes { get; set; }
    public int TotalMappedCodes { get; set; }
    public int TotalCrosswalks { get; set; }
    public double OverallCoverage { get; set; }
}

public class StandardCoverage
{
    public byte StandardID { get; set; }
    public string StandardName { get; set; } = string.Empty;
    public int TotalCodes { get; set; }
    public int MappedCodes { get; set; }
    public int UnmappedCodes { get; set; }
    public double CoveragePercentage { get; set; }
}
