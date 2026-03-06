using ClassMap.Models;
using Microsoft.EntityFrameworkCore;
using System.Text;
using System.Text.RegularExpressions;

namespace ClassMap.Services
{
    /// <summary>
    /// Service for enriching IFC files with classification codes from ClassMap standards
    /// </summary>
    public class IfcEnrichmentService
    {
        private readonly ClassificationMappingContext _context;
        private readonly ILogger<IfcEnrichmentService> _logger;

        public IfcEnrichmentService(
            ClassificationMappingContext context,
            ILogger<IfcEnrichmentService> logger)
        {
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Enriches an IFC file with classification codes from a specified standard
        /// </summary>
        public async Task<IfcEnrichmentResult> EnrichIfcFile(
            Stream ifcStream,
            byte targetStandardId,
            bool addIfMissing = true,
            bool overwriteExisting = false)
        {
            var result = new IfcEnrichmentResult();

            try
            {
                // Read IFC file
                using var reader = new StreamReader(ifcStream);
                var ifcContent = await reader.ReadToEndAsync();

                // Get target standard info
                var targetStandard = await _context.Standards
                    .FirstOrDefaultAsync(s => s.StandardID == targetStandardId);

                if (targetStandard == null)
                {
                    result.Success = false;
                    result.ErrorMessage = "Target standard not found";
                    return result;
                }

                result.TargetStandardName = targetStandard.StandardName;

                // Parse IFC file
                var ifcLines = ifcContent.Split('\n').ToList();
                var entities = ExtractIfcEntities(ifcLines);

                result.TotalEntitiesFound = entities.Count;

                // Get IFC standard
                var ifcStandard = await _context.Standards
                    .FirstOrDefaultAsync(s => s.StandardNumberUndated.StartsWith("IFC") || 
                                            s.StandardNumberUndated.StartsWith("ISO 16739"));

                if (ifcStandard == null)
                {
                    _logger.LogWarning("IFC standard not found in database");
                }

                // Find classifications to add
                var classificationsToAdd = new Dictionary<string, ClassificationInfo>();
                var nextId = GetNextAvailableId(ifcLines);

                foreach (var entity in entities)
                {
                    var entityType = entity.Type;

                    // Check if entity already has classification
                    if (!overwriteExisting && HasClassification(ifcLines, entity.Id))
                    {
                        result.SkippedCount++;
                        continue;
                    }

                    // Find mapping from IFC entity to target standard
                    var classificationCode = await FindClassificationCode(
                        ifcStandard?.StandardID,
                        entityType,
                        targetStandardId);

                    if (classificationCode != null)
                    {
                        classificationsToAdd[entity.Id] = new ClassificationInfo
                        {
                            EntityId = entity.Id,
                            EntityType = entityType,
                            Code = classificationCode.Code,
                            Name = classificationCode.Name,
                            Description = classificationCode.Description
                        };

                        result.EnrichedCount++;
                    }
                    else
                    {
                        result.UnmappedEntities.Add(new UnmappedEntity
                        {
                            EntityType = entityType,
                            EntityId = entity.Id
                        });
                    }
                }

                // Generate enriched IFC content
                if (classificationsToAdd.Any())
                {
                    var enrichedContent = AddClassificationsToIfc(
                        ifcLines,
                        classificationsToAdd,
                        targetStandard,
                        ref nextId);

                    result.EnrichedIfcContent = enrichedContent;
                }
                else
                {
                    result.EnrichedIfcContent = ifcContent;
                }

                result.Success = true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error enriching IFC file");
                result.Success = false;
                result.ErrorMessage = ex.Message;
            }

            return result;
        }

        /// <summary>
        /// Extract IFC entities from file lines
        /// </summary>
        private List<IfcEntity> ExtractIfcEntities(List<string> lines)
        {
            var entities = new List<IfcEntity>();
            var entityPattern = new Regex(@"^#(\d+)=\s*([A-Z0-9_]+)\(");

            foreach (var line in lines)
            {
                var match = entityPattern.Match(line);
                if (match.Success)
                {
                    var id = match.Groups[1].Value;
                    var type = match.Groups[2].Value;

                    // Only include classifiable entities (products, not relationships)
                    if (IsClassifiableEntity(type))
                    {
                        entities.Add(new IfcEntity
                        {
                            Id = id,
                            Type = type,
                            Line = line
                        });
                    }
                }
            }

            return entities;
        }

        /// <summary>
        /// Check if an IFC entity type is classifiable (products, not relationships)
        /// </summary>
        private bool IsClassifiableEntity(string entityType)
        {
            // List of common classifiable IFC entities
            var classifiableTypes = new[]
            {
                "IFCPUMP", "IFCBOILER", "IFCCHILLER", "IFCFAN", "IFCVALVE",
                "IFCUNITARYEQUIPMENT", "IFCAIRTERMINALBOX", "IFCAIRTERMINAL",
                "IFCDAMPER", "IFCFILTER", "IFCDUCTFITTING", "IFCDUCTSEGMENT",
                "IFCPIPEFITTING", "IFCPIPESEGMENT", "IFCTANK", "IFCSPACEHEATER",
                "IFCELECTRICDISTRIBUTIONBOARD", "IFCSWITCHINGDEVICE", "IFCLIGHTFIXTURE",
                "IFCOUTLET", "IFCTRANSFORMER", "IFCMOTORCONNECTION",
                "IFCFIRESUPPRESSIONTERMINAL", "IFCALARM", "IFCPROTECTIVEDEVICE",
                "IFCWALL", "IFCWALLSTANDARDCASE", "IFCSLAB", "IFCBEAM", "IFCCOLUMN",
                "IFCDOOR", "IFCWINDOW", "IFCROOF", "IFCSTAIR", "IFCRAILING"
            };

            return classifiableTypes.Contains(entityType.ToUpper());
        }

        /// <summary>
        /// Check if entity already has a classification
        /// </summary>
        private bool HasClassification(List<string> lines, string entityId)
        {
            // Look for IfcRelAssociatesClassification referencing this entity
            var relPattern = new Regex($@"IFCRELASSOCIATESCLASSIFICATION.*#({entityId})");

            foreach (var line in lines)
            {
                if (relPattern.IsMatch(line))
                {
                    return true;
                }
            }

            return false;
        }

        /// <summary>
        /// Find classification code for IFC entity in target standard
        /// </summary>
        private async Task<ClassificationCode?> FindClassificationCode(
            byte? ifcStandardId,
            string entityType,
            byte targetStandardId)
        {
            if (ifcStandardId == null)
            {
                // Try to find by entity type name match
                return await _context.ClassificationCodes
                    .FirstOrDefaultAsync(cc =>
                        cc.StandardID == targetStandardId &&
                        cc.Code.ToUpper() == entityType.ToUpper());
            }

            // Find crosswalk from IFC entity to target standard
            // First, find the source classification code
            var sourceCode = await _context.ClassificationCodes
                .FirstOrDefaultAsync(cc =>
                    cc.StandardID == ifcStandardId &&
                    cc.Code.ToUpper() == entityType.ToUpper());

            if (sourceCode == null)
                return null;

            // Find crosswalk
            var crosswalk = await _context.Crosswalks
                .FirstOrDefaultAsync(c =>
                    c.SourceSystem == ifcStandardId &&
                    c.SourceID == sourceCode.ClassificationCodeID &&
                    c.TargetSystem == targetStandardId);

            if (crosswalk == null || crosswalk.TargetID == null)
                return null;

            // Get the target classification code
            return await _context.ClassificationCodes
                .FirstOrDefaultAsync(cc => cc.ClassificationCodeID == crosswalk.TargetID);
        }

        /// <summary>
        /// Get next available ID in IFC file
        /// </summary>
        private int GetNextAvailableId(List<string> lines)
        {
            var maxId = 0;
            var idPattern = new Regex(@"^#(\d+)=");

            foreach (var line in lines)
            {
                var match = idPattern.Match(line);
                if (match.Success)
                {
                    var id = int.Parse(match.Groups[1].Value);
                    if (id > maxId) maxId = id;
                }
            }

            return maxId + 1;
        }

        /// <summary>
        /// Add classifications to IFC file
        /// </summary>
        private string AddClassificationsToIfc(
            List<string> lines,
            Dictionary<string, ClassificationInfo> classifications,
            Standard targetStandard,
            ref int nextId)
        {
            var result = new StringBuilder();
            var insertionIndex = FindInsertionPoint(lines);

            // Create IfcClassification entity
            var classificationId = nextId++;
            var classificationEntity = CreateIfcClassification(
                classificationId,
                targetStandard);

            // Create IfcClassificationReference entities
            var classificationRefs = new Dictionary<string, int>();
            var classificationRefEntities = new StringBuilder();

            foreach (var kvp in classifications)
            {
                var refId = nextId++;
                classificationRefs[kvp.Key] = refId;

                classificationRefEntities.AppendLine(
                    CreateIfcClassificationReference(
                        refId,
                        kvp.Value,
                        classificationId));
            }

            // Create IfcRelAssociatesClassification entities
            var relEntities = new StringBuilder();
            foreach (var kvp in classifications)
            {
                var relId = nextId++;
                relEntities.AppendLine(
                    CreateIfcRelAssociatesClassification(
                        relId,
                        kvp.Value.EntityId,
                        classificationRefs[kvp.Key]));
            }

            // Build result
            for (int i = 0; i < lines.Count; i++)
            {
                result.AppendLine(lines[i]);

                // Insert classifications before ENDSEC
                if (i == insertionIndex)
                {
                    result.AppendLine(classificationEntity);
                    result.Append(classificationRefEntities);
                    result.Append(relEntities);
                }
            }

            return result.ToString();
        }

        /// <summary>
        /// Find appropriate insertion point in IFC file
        /// </summary>
        private int FindInsertionPoint(List<string> lines)
        {
            // Find last entity before ENDSEC in DATA section
            for (int i = lines.Count - 1; i >= 0; i--)
            {
                if (lines[i].Contains("ENDSEC") && i > 0)
                {
                    // Find last entity before this ENDSEC
                    for (int j = i - 1; j >= 0; j--)
                    {
                        if (lines[j].TrimStart().StartsWith("#"))
                        {
                            return j;
                        }
                    }
                }
            }

            return lines.Count - 1;
        }

        /// <summary>
        /// Create IfcClassification entity
        /// </summary>
        private string CreateIfcClassification(int id, Standard standard)
        {
            var source = EscapeIfcString(standard.StandardNumberUndated);
            var edition = EscapeIfcString(standard.Version?.ToString());
            var name = EscapeIfcString(standard.StandardName);
            var date = standard.PublicationDate?.ToString("yyyy-MM-dd") ?? "Unknown";

            return $"#{id}=IFCCLASSIFICATION('{source}','{edition}',IFCDATE('{date}'),'{name}',$,$,$);";
        }

        /// <summary>
        /// Create IfcClassificationReference entity
        /// </summary>
        private string CreateIfcClassificationReference(
            int id,
            ClassificationInfo info,
            int classificationId)
        {
            var code = EscapeIfcString(info.Code);
            var name = EscapeIfcString(info.Name);

            return $"#{id}=IFCCLASSIFICATIONREFERENCE($,'{code}','{name}',#{classificationId},$,$);";
        }

        /// <summary>
        /// Create IfcRelAssociatesClassification entity
        /// </summary>
        private string CreateIfcRelAssociatesClassification(
            int id,
            string entityId,
            int classificationRefId)
        {
            var guid = GenerateIfcGuid();

            return $"#{id}=IFCRELASSOCIATESCLASSIFICATION('{guid}',$,$,$,(#{entityId}),#{classificationRefId});";
        }

        /// <summary>
        /// Generate IFC-compliant GUID
        /// </summary>
        private string GenerateIfcGuid()
        {
            // Simplified IFC GUID generation (22 characters, Base64-like)
            var guid = Guid.NewGuid();
            var bytes = guid.ToByteArray();
            var chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$";

            var result = new char[22];
            for (int i = 0; i < 22; i++)
            {
                result[i] = chars[bytes[i % 16] % chars.Length];
            }

            return new string(result);
        }

        /// <summary>
        /// Escape string for IFC format
        /// </summary>
        private string EscapeIfcString(string? input)
        {
            if (string.IsNullOrEmpty(input))
                return string.Empty;

            return input.Replace("'", "''").Replace("\\", "\\\\");
        }

        /// <summary>
        /// Get enrichment statistics
        /// </summary>
        public async Task<IfcAnalysisResult> AnalyzeIfcFile(Stream ifcStream)
        {
            var result = new IfcAnalysisResult();

            try
            {
                using var reader = new StreamReader(ifcStream);
                var ifcContent = await reader.ReadToEndAsync();
                var lines = ifcContent.Split('\n').ToList();

                var entities = ExtractIfcEntities(lines);
                result.TotalEntities = entities.Count;

                // Group by type
                result.EntityCounts = entities
                    .GroupBy(e => e.Type)
                    .ToDictionary(g => g.Key, g => g.Count());

                // Check existing classifications
                result.EntitiesWithClassification = entities
                    .Count(e => HasClassification(lines, e.Id));

                result.EntitiesWithoutClassification = result.TotalEntities - result.EntitiesWithClassification;

                result.Success = true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error analyzing IFC file");
                result.Success = false;
                result.ErrorMessage = ex.Message;
            }

            return result;
        }
    }

    #region Models

    public class IfcEnrichmentResult
    {
        public bool Success { get; set; }
        public string? ErrorMessage { get; set; }
        public string? TargetStandardName { get; set; }
        public int TotalEntitiesFound { get; set; }
        public int EnrichedCount { get; set; }
        public int SkippedCount { get; set; }
        public List<UnmappedEntity> UnmappedEntities { get; set; } = new();
        public string? EnrichedIfcContent { get; set; }
    }

    public class IfcAnalysisResult
    {
        public bool Success { get; set; }
        public string? ErrorMessage { get; set; }
        public int TotalEntities { get; set; }
        public int EntitiesWithClassification { get; set; }
        public int EntitiesWithoutClassification { get; set; }
        public Dictionary<string, int> EntityCounts { get; set; } = new();
    }

    public class UnmappedEntity
    {
        public string EntityType { get; set; } = string.Empty;
        public string EntityId { get; set; } = string.Empty;
    }

    public class IfcEntity
    {
        public string Id { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public string Line { get; set; } = string.Empty;
    }

    public class ClassificationInfo
    {
        public string EntityId { get; set; } = string.Empty;
        public string EntityType { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
    }

    #endregion
}
