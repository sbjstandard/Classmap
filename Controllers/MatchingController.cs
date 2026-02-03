using ClassMap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClassMap.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class MatchingController : ControllerBase
{
    private readonly CodeMatchingService _matchingService;

    public MatchingController(CodeMatchingService matchingService)
    {
        _matchingService = matchingService;
    }

    /// <summary>
    /// Find potential matches between classification codes across standards
    /// </summary>
    [HttpPost("find-matches")]
    public async Task<ActionResult<MatchingReport>> FindMatches([FromBody] MatchingOptions options)
    {
        var report = await _matchingService.FindMatchesAsync(options);
        return Ok(report);
    }

    /// <summary>
    /// Find matches between two specific standards
    /// </summary>
    [HttpGet("find-matches/{sourceStandardId}/{targetStandardId}")]
    public async Task<ActionResult<MatchingReport>> FindMatchesBetweenStandards(
        int sourceStandardId, 
        int targetStandardId,
        [FromQuery] double minConfidence = 0.7,
        [FromQuery] int maxResults = 1000)
    {
        var options = new MatchingOptions
        {
            SourceStandardId = sourceStandardId,
            TargetStandardId = targetStandardId,
            MinimumConfidence = minConfidence,
            MaxResults = maxResults
        };

        var report = await _matchingService.FindMatchesAsync(options);
        return Ok(report);
    }

    /// <summary>
    /// Find matches for all codes in a specific standard against all other standards
    /// </summary>
    [HttpGet("find-matches/{sourceStandardId}")]
    public async Task<ActionResult<MatchingReport>> FindMatchesForStandard(
        int sourceStandardId,
        [FromQuery] double minConfidence = 0.7,
        [FromQuery] int maxResults = 1000)
    {
        var options = new MatchingOptions
        {
            SourceStandardId = sourceStandardId,
            MinimumConfidence = minConfidence,
            MaxResults = maxResults
        };

        var report = await _matchingService.FindMatchesAsync(options);
        return Ok(report);
    }

    /// <summary>
    /// Find all possible matches across all standards
    /// </summary>
    [HttpGet("find-all-matches")]
    public async Task<ActionResult<MatchingReport>> FindAllMatches(
        [FromQuery] double minConfidence = 0.8,
        [FromQuery] int maxResults = 500)
    {
        var options = new MatchingOptions
        {
            MinimumConfidence = minConfidence,
            MaxResults = maxResults
        };

        var report = await _matchingService.FindMatchesAsync(options);
        return Ok(report);
    }

    /// <summary>
    /// Create crosswalks from a list of matches
    /// </summary>
    [HttpPost("create-crosswalks")]
    public async Task<ActionResult<object>> CreateCrosswalks(
        [FromBody] CreateCrosswalksRequest request)
    {
        var count = await _matchingService.CreateCrosswalksFromMatchesAsync(
            request.Matches, 
            request.DefaultItemId);

        return Ok(new
        {
            created = count,
            message = $"Successfully created {count} crosswalk mappings"
        });
    }

    /// <summary>
    /// Auto-match and create crosswalks in one step
    /// </summary>
    [HttpPost("auto-map")]
    public async Task<ActionResult<object>> AutoMap([FromBody] AutoMapRequest request)
    {
        // Find matches
        var report = await _matchingService.FindMatchesAsync(request.Options);

        // Filter by minimum confidence if auto-creating
        var matchesToCreate = report.PotentialMatches
            .Where(m => m.ConfidenceScore >= request.AutoCreateThreshold)
            .ToList();

        // Create crosswalks
        int created = 0;
        if (matchesToCreate.Any())
        {
            created = await _matchingService.CreateCrosswalksFromMatchesAsync(
                matchesToCreate, 
                request.DefaultItemId);
        }

        return Ok(new
        {
            totalMatchesFound = report.TotalMatches,
            matchesAboveThreshold = matchesToCreate.Count,
            crosswalksCreated = created,
            duration = report.DurationSeconds,
            report = new
            {
                matches = report.PotentialMatches.Take(10).Select(m => new
                {
                    sourceCode = m.SourceCode.Code,
                    sourceName = m.SourceCode.Name,
                    sourceStandard = m.SourceCode.StandardID,
                    targetCode = m.TargetCode.Code,
                    targetName = m.TargetCode.Name,
                    targetStandard = m.TargetCode.StandardID,
                    confidence = m.ConfidenceScore,
                    matchType = m.MatchType,
                    reason = m.Reason
                }).ToList()
            }
        });
    }
}

public class CreateCrosswalksRequest
{
    public List<CodeMatch> Matches { get; set; } = new();
    public int DefaultItemId { get; set; } = 1;
}

public class AutoMapRequest
{
    public MatchingOptions Options { get; set; } = new();
    public double AutoCreateThreshold { get; set; } = 0.9;
    public int DefaultItemId { get; set; } = 1;
}
