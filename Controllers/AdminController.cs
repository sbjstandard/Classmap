using ClassMap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClassMap.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class AdminController : ControllerBase
{
    private readonly DataValidationService _validationService;

    public AdminController(DataValidationService validationService)
    {
        _validationService = validationService;
    }

    /// <summary>
    /// Validates all crosswalks and returns a detailed report
    /// </summary>
    [HttpGet("validate/crosswalks")]
    public async Task<ActionResult<DataValidationReport>> ValidateCrosswalks()
    {
        var report = await _validationService.ValidateCrosswalksAsync();
        return Ok(report);
    }

    /// <summary>
    /// Validates all classification codes and returns a detailed report
    /// </summary>
    [HttpGet("validate/codes")]
    public async Task<ActionResult<CodeValidationReport>> ValidateCodes()
    {
        var report = await _validationService.ValidateClassificationCodesAsync();
        return Ok(report);
    }

    /// <summary>
    /// Cleans up invalid crosswalks (dry run by default)
    /// </summary>
    [HttpPost("cleanup/crosswalks")]
    public async Task<ActionResult<object>> CleanupCrosswalks([FromQuery] bool dryRun = true)
    {
        var count = await _validationService.CleanupInvalidCrosswalksAsync(dryRun);
        
        return Ok(new
        {
            mode = dryRun ? "dry-run" : "executed",
            invalidCrosswalksFound = count,
            message = dryRun 
                ? $"Found {count} invalid crosswalks. Set dryRun=false to delete them."
                : $"Successfully deleted {count} invalid crosswalks."
        });
    }

    /// <summary>
    /// Get data quality summary
    /// </summary>
    [HttpGet("data-quality")]
    public async Task<ActionResult<object>> GetDataQuality()
    {
        var crosswalkReport = await _validationService.ValidateCrosswalksAsync();
        var codeReport = await _validationService.ValidateClassificationCodesAsync();

        return Ok(new
        {
            crosswalks = new
            {
                total = crosswalkReport.TotalCount,
                valid = crosswalkReport.ValidCount,
                invalid = crosswalkReport.InvalidCount,
                validPercentage = crosswalkReport.TotalCount > 0 
                    ? Math.Round((double)crosswalkReport.ValidCount / crosswalkReport.TotalCount * 100, 2) 
                    : 0
            },
            codes = new
            {
                total = codeReport.TotalCount,
                valid = codeReport.ValidCount,
                invalid = codeReport.InvalidCount,
                validPercentage = codeReport.TotalCount > 0 
                    ? Math.Round((double)codeReport.ValidCount / codeReport.TotalCount * 100, 2) 
                    : 0
            }
        });
    }
}
