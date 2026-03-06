using ClassMap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClassMap.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class IfcEnrichmentController : ControllerBase
    {
        private readonly IfcEnrichmentService _enrichmentService;
        private readonly ClassificationMappingContext _context;
        private readonly ILogger<IfcEnrichmentController> _logger;

        public IfcEnrichmentController(
            IfcEnrichmentService enrichmentService,
            ClassificationMappingContext context,
            ILogger<IfcEnrichmentController> logger)
        {
            _enrichmentService = enrichmentService;
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Analyze IFC file to see what can be enriched
        /// </summary>
        [HttpPost("analyze")]
        public async Task<IActionResult> AnalyzeIfc(IFormFile file)
        {
            try
            {
                if (file == null || file.Length == 0)
                {
                    return BadRequest(new { message = "No file uploaded" });
                }

                if (!file.FileName.EndsWith(".ifc", StringComparison.OrdinalIgnoreCase))
                {
                    return BadRequest(new { message = "File must be an IFC file (.ifc)" });
                }

                using var stream = file.OpenReadStream();
                var result = await _enrichmentService.AnalyzeIfcFile(stream);

                if (!result.Success)
                {
                    return BadRequest(new { message = result.ErrorMessage });
                }

                // Get available standards for mapping
                var standards = await _context.Standards
                    .Select(s => new
                    {
                        s.StandardID,
                        StandardNumber = s.StandardNumberUndated,
                        Name = s.StandardName
                    })
                    .ToListAsync();

                return Ok(new
                {
                    analysis = result,
                    availableStandards = standards
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error analyzing IFC file");
                return StatusCode(500, new { message = "Error analyzing file: " + ex.Message });
            }
        }

        /// <summary>
        /// Enrich IFC file with classification codes
        /// </summary>
        [HttpPost("enrich")]
        public async Task<IActionResult> EnrichIfc(
            [FromForm] IFormFile file,
            [FromForm] byte targetStandardId,
            [FromForm] bool overwriteExisting = false)
        {
            try
            {
                if (file == null || file.Length == 0)
                {
                    return BadRequest(new { message = "No file uploaded" });
                }

                if (!file.FileName.EndsWith(".ifc", StringComparison.OrdinalIgnoreCase))
                {
                    return BadRequest(new { message = "File must be an IFC file (.ifc)" });
                }

                using var stream = file.OpenReadStream();
                var result = await _enrichmentService.EnrichIfcFile(
                    stream,
                    targetStandardId,
                    addIfMissing: true,
                    overwriteExisting: overwriteExisting);

                if (!result.Success)
                {
                    return BadRequest(new
                    {
                        message = result.ErrorMessage
                    });
                }

                // Return enrichment summary (not the file yet)
                return Ok(new
                {
                    success = true,
                    standard = result.TargetStandardName,
                    totalEntities = result.TotalEntitiesFound,
                    enriched = result.EnrichedCount,
                    skipped = result.SkippedCount,
                    unmapped = result.UnmappedEntities.Count,
                    unmappedDetails = result.UnmappedEntities
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error enriching IFC file");
                return StatusCode(500, new { message = "Error enriching file: " + ex.Message });
            }
        }

        /// <summary>
        /// Download enriched IFC file
        /// </summary>
        [HttpPost("enrich/download")]
        public async Task<IActionResult> EnrichAndDownload(
            [FromForm] IFormFile file,
            [FromForm] byte targetStandardId,
            [FromForm] bool overwriteExisting = false)
        {
            try
            {
                if (file == null || file.Length == 0)
                {
                    return BadRequest(new { message = "No file uploaded" });
                }

                if (!file.FileName.EndsWith(".ifc", StringComparison.OrdinalIgnoreCase))
                {
                    return BadRequest(new { message = "File must be an IFC file (.ifc)" });
                }

                using var stream = file.OpenReadStream();
                var result = await _enrichmentService.EnrichIfcFile(
                    stream,
                    targetStandardId,
                    addIfMissing: true,
                    overwriteExisting: overwriteExisting);

                if (!result.Success || string.IsNullOrEmpty(result.EnrichedIfcContent))
                {
                    return BadRequest(new { message = result.ErrorMessage ?? "Failed to enrich file" });
                }

                // Generate filename
                var originalName = Path.GetFileNameWithoutExtension(file.FileName);
                var standardName = result.TargetStandardName?.Replace(" ", "_") ?? "classified";
                var newFileName = $"{originalName}_{standardName}_enriched.ifc";

                // Return file
                var bytes = System.Text.Encoding.UTF8.GetBytes(result.EnrichedIfcContent);
                return File(bytes, "application/ifc", newFileName);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error enriching IFC file");
                return StatusCode(500, new { message = "Error enriching file: " + ex.Message });
            }
        }

        /// <summary>
        /// Get statistics about potential enrichment
        /// </summary>
        [HttpGet("stats")]
        public async Task<IActionResult> GetEnrichmentStats()
        {
            try
            {
                // Get IFC standard
                var ifcStandard = await _context.Standards
                    .FirstOrDefaultAsync(s => s.StandardNumberUndated.StartsWith("IFC"));

                if (ifcStandard == null)
                {
                    return Ok(new
                    {
                        message = "IFC standard not found. Please import IFC schema first.",
                        mappings = 0
                    });
                }

                // Get all standards
                var standards = await _context.Standards
                    .Where(s => s.StandardID != ifcStandard.StandardID)
                    .ToListAsync();

                // Get crosswalk counts
                var crosswalkCounts = new List<object>();

                foreach (var standard in standards)
                {
                    var count = await _context.Crosswalks
                        .CountAsync(c =>
                            c.SourceSystem == ifcStandard.StandardID &&
                            c.TargetSystem == standard.StandardID);

                    if (count > 0)
                    {
                        crosswalkCounts.Add(new
                        {
                            standardId = standard.StandardID,
                            standardName = standard.StandardName,
                            standardNumber = standard.StandardNumberUndated,
                            mappingCount = count
                        });
                    }
                }

                return Ok(new
                {
                    ifcStandard = new
                    {
                        ifcStandard.StandardID,
                        Name = ifcStandard.StandardName,
                        StandardNumber = ifcStandard.StandardNumberUndated
                    },
                    availableEnrichments = crosswalkCounts,
                    totalMappings = crosswalkCounts.Sum(c => (int)c.GetType().GetProperty("mappingCount")!.GetValue(c)!)
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting enrichment stats");
                return StatusCode(500, new { message = "Error getting stats: " + ex.Message });
            }
        }

        /// <summary>
        /// Get detailed mapping preview
        /// </summary>
        [HttpGet("preview/{targetStandardId}")]
        public async Task<IActionResult> GetMappingPreview(byte targetStandardId)
        {
            try
            {
                // Get IFC standard
                var ifcStandard = await _context.Standards
                    .FirstOrDefaultAsync(s => s.StandardNumberUndated.StartsWith("IFC"));

                if (ifcStandard == null)
                {
                    return NotFound(new { message = "IFC standard not found" });
                }

                // Get target standard
                var targetStandard = await _context.Standards
                    .FirstOrDefaultAsync(s => s.StandardID == targetStandardId);

                if (targetStandard == null)
                {
                    return NotFound(new { message = "Target standard not found" });
                }

                // Get mappings - need to join through classification codes
                var mappings = await (
                    from cw in _context.Crosswalks
                    join srcCode in _context.ClassificationCodes on cw.SourceID equals srcCode.ClassificationCodeID
                    join tgtCode in _context.ClassificationCodes on cw.TargetID equals tgtCode.ClassificationCodeID
                    where cw.SourceSystem == ifcStandard.StandardID &&
                          cw.TargetSystem == targetStandardId
                    select new
                    {
                        ifcEntity = srcCode.Code,
                        ifcName = srcCode.Name,
                        targetCode = tgtCode.Code,
                        targetName = tgtCode.Name,
                        relationship = cw.RelationshipType
                    }
                ).ToListAsync();

                return Ok(new
                {
                    sourceStandard = new
                    {
                        ifcStandard.StandardID,
                        Name = ifcStandard.StandardName,
                        StandardNumber = ifcStandard.StandardNumberUndated
                    },
                    targetStandard = new
                    {
                        targetStandard.StandardID,
                        Name = targetStandard.StandardName,
                        StandardNumber = targetStandard.StandardNumberUndated
                    },
                    mappings,
                    totalMappings = mappings.Count
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting mapping preview");
                return StatusCode(500, new { message = "Error getting preview: " + ex.Message });
            }
        }
    }
}
