using ClassMap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClassMap.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ImportExportController : ControllerBase
{
    private readonly ImportExportService _importExportService;

    public ImportExportController(ImportExportService importExportService)
    {
        _importExportService = importExportService;
    }

    /// <summary>
    /// Export classification codes to CSV
    /// </summary>
    [HttpGet("codes/export")]
    public async Task<IActionResult> ExportCodes([FromQuery] int? standardId = null)
    {
        var csv = await _importExportService.ExportCodesToCSV(standardId);
        var fileName = standardId.HasValue 
            ? $"codes_standard_{standardId}_{DateTime.Now:yyyyMMdd}.csv"
            : $"codes_all_{DateTime.Now:yyyyMMdd}.csv";
        
        return File(System.Text.Encoding.UTF8.GetBytes(csv), "text/csv", fileName);
    }

    /// <summary>
    /// Export crosswalks to CSV
    /// </summary>
    [HttpGet("crosswalks/export")]
    public async Task<IActionResult> ExportCrosswalks()
    {
        var csv = await _importExportService.ExportCrosswalksToCSV();
        var fileName = $"crosswalks_{DateTime.Now:yyyyMMdd}.csv";
        
        return File(System.Text.Encoding.UTF8.GetBytes(csv), "text/csv", fileName);
    }

    /// <summary>
    /// Import classification codes from CSV
    /// </summary>
    [HttpPost("codes/import/{standardId}")]
    public async Task<ActionResult<ImportResult>> ImportCodes(int standardId, [FromBody] ImportRequest request)
    {
        var result = await _importExportService.ImportCodesFromCSV(request.CsvContent, standardId);
        
        if (result.Success || result.Imported > 0)
        {
            return Ok(result);
        }
        
        return BadRequest(result);
    }

    /// <summary>
    /// Import crosswalks from CSV.
    /// CSV columns: SourceStandardID, SourceCode, TargetStandardID, TargetCode, RelationshipType
    /// </summary>
    [HttpPost("crosswalks/import")]
    public async Task<ActionResult<ImportResult>> ImportCrosswalks([FromBody] ImportRequest request)
    {
        var result = await _importExportService.ImportCrosswalksFromCSV(request.CsvContent);

        if (result.Success || result.Imported > 0)
        {
            return Ok(result);
        }

        return BadRequest(result);
    }

    /// <summary>
    /// Get mapping coverage statistics
    /// </summary>
    [HttpGet("coverage")]
    public async Task<ActionResult<MappingCoverageReport>> GetCoverage()
    {
        var report = await _importExportService.GetMappingCoverage();
        return Ok(report);
    }
}

public class ImportRequest
{
    public string CsvContent { get; set; } = string.Empty;
}
