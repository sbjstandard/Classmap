using ClassMap.Models;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

namespace ClassMap.Services;

public class CodeMatchingService
{
    private readonly ClassificationMappingContext _context;

    public CodeMatchingService(ClassificationMappingContext context)
    {
        _context = context;
    }

    public async Task<MatchingReport> FindMatchesAsync(MatchingOptions options)
    {
        var report = new MatchingReport
        {
            Options = options,
            StartTime = DateTime.UtcNow
        };

        // Get all codes
        var allCodes = await _context.ClassificationCodes
            .ToListAsync();

        // Get existing crosswalks to avoid duplicates
        var existingCrosswalks = await _context.Crosswalks
            .Select(cw => new { cw.SourceID, cw.TargetID, cw.SourceSystem, cw.TargetSystem })
            .ToListAsync();

        var existingMappings = new HashSet<string>();
        foreach (var cw in existingCrosswalks)
        {
            if (cw.SourceID.HasValue && cw.TargetID.HasValue)
            {
                existingMappings.Add($"{cw.SourceID}_{cw.TargetID}");
                existingMappings.Add($"{cw.TargetID}_{cw.SourceID}"); // Bidirectional check
            }
        }

        // Group codes by standard
        var codesByStandard = allCodes.GroupBy(c => c.StandardID).ToDictionary(g => g.Key, g => g.ToList());

        // Find matches between specified standards or all standards
        var standardPairs = GetStandardPairs(options, codesByStandard.Keys.ToList());

        foreach (var (sourceStandardId, targetStandardId) in standardPairs)
        {
            if (!codesByStandard.ContainsKey((byte)sourceStandardId) || !codesByStandard.ContainsKey((byte)targetStandardId))
                continue;

            var sourceCodes = codesByStandard[(byte)sourceStandardId];
            var targetCodes = codesByStandard[(byte)targetStandardId];

            foreach (var sourceCode in sourceCodes)
            {
                foreach (var targetCode in targetCodes)
                {
                    // Skip if already mapped
                    var mappingKey = $"{sourceCode.ClassificationCodeID}_{targetCode.ClassificationCodeID}";
                    if (existingMappings.Contains(mappingKey))
                        continue;

                    // Calculate similarity
                    var similarity = CalculateSimilarity(sourceCode, targetCode, options);

                    if (similarity.Score >= options.MinimumConfidence)
                    {
                        report.PotentialMatches.Add(new CodeMatch
                        {
                            SourceCode = sourceCode,
                            TargetCode = targetCode,
                            ConfidenceScore = similarity.Score,
                            MatchType = similarity.MatchType,
                            Reason = similarity.Reason
                        });
                    }
                }
            }
        }

        // Sort by confidence score
        report.PotentialMatches = report.PotentialMatches
            .OrderByDescending(m => m.ConfidenceScore)
            .Take(options.MaxResults)
            .ToList();

        report.EndTime = DateTime.UtcNow;
        report.TotalMatches = report.PotentialMatches.Count;

        return report;
    }

    public async Task<int> CreateCrosswalksFromMatchesAsync(List<CodeMatch> matches, int defaultItemId = 1)
    {
        var crosswalks = new List<Crosswalk>();

        foreach (var match in matches)
        {
            // Check if crosswalk already exists
            var exists = await _context.Crosswalks.AnyAsync(cw =>
                (cw.SourceID == match.SourceCode.ClassificationCodeID && cw.TargetID == match.TargetCode.ClassificationCodeID) ||
                (cw.SourceID == match.TargetCode.ClassificationCodeID && cw.TargetID == match.SourceCode.ClassificationCodeID));

            if (exists)
                continue;

            var crosswalk = new Crosswalk
            {
                ItemID = (short)defaultItemId,
                SourceSystem = match.SourceCode.StandardID,
                SourceID = match.SourceCode.ClassificationCodeID,
                TargetSystem = match.TargetCode.StandardID,
                TargetID = match.TargetCode.ClassificationCodeID,
                RelationshipType = match.MatchType,
                Notes = $"Auto-matched with {match.ConfidenceScore:P0} confidence. {match.Reason}"
            };

            crosswalks.Add(crosswalk);
        }

        if (crosswalks.Any())
        {
            _context.Crosswalks.AddRange(crosswalks);
            await _context.SaveChangesAsync();
        }

        return crosswalks.Count;
    }

    private SimilarityResult CalculateSimilarity(ClassificationCode source, ClassificationCode target, MatchingOptions options)
    {
        var scores = new List<(double score, string type, string reason)>();

        // 1. Exact code match (highest confidence)
        if (options.UseExactMatch && source.Code.Equals(target.Code, StringComparison.OrdinalIgnoreCase))
        {
            scores.Add((1.0, "Exact Code Match", $"Codes are identical: '{source.Code}'"));
        }

        // 2. Exact name match
        if (options.UseNameMatch && source.Name.Equals(target.Name, StringComparison.OrdinalIgnoreCase))
        {
            scores.Add((0.95, "Exact Name Match", $"Names are identical: '{source.Name}'"));
        }

        // 3. Fuzzy code similarity
        if (options.UseFuzzyMatch)
        {
            var codeSimilarity = CalculateLevenshteinSimilarity(source.Code, target.Code);
            if (codeSimilarity >= 0.8)
            {
                scores.Add((codeSimilarity * 0.85, "Similar Code", $"Codes are {codeSimilarity:P0} similar"));
            }
        }

        // 4. Fuzzy name similarity
        if (options.UseFuzzyMatch)
        {
            var nameSimilarity = CalculateLevenshteinSimilarity(source.Name, target.Name);
            if (nameSimilarity >= 0.8)
            {
                scores.Add((nameSimilarity * 0.8, "Similar Name", $"Names are {nameSimilarity:P0} similar"));
            }
        }

        // 5. Description similarity
        if (options.UseDescriptionMatch && !string.IsNullOrEmpty(source.Description) && !string.IsNullOrEmpty(target.Description))
        {
            var descSimilarity = CalculateLevenshteinSimilarity(source.Description, target.Description);
            if (descSimilarity >= 0.7)
            {
                scores.Add((descSimilarity * 0.6, "Similar Description", $"Descriptions are {descSimilarity:P0} similar"));
            }
        }

        // 6. Partial code match (e.g., "UAC" in both codes)
        if (options.UsePartialMatch)
        {
            var codeWords = ExtractWords(source.Code);
            var targetWords = ExtractWords(target.Code);
            var commonWords = codeWords.Intersect(targetWords, StringComparer.OrdinalIgnoreCase).ToList();
            
            if (commonWords.Any() && codeWords.Any())
            {
                var wordMatchScore = (double)commonWords.Count / Math.Max(codeWords.Count, targetWords.Count);
                if (wordMatchScore >= 0.5)
                {
                    scores.Add((wordMatchScore * 0.7, "Partial Code Match", $"Codes share components: {string.Join(", ", commonWords)}"));
                }
            }
        }

        // 7. Keyword matching in names
        if (options.UseKeywordMatch)
        {
            var sourceKeywords = ExtractKeywords(source.Name);
            var targetKeywords = ExtractKeywords(target.Name);
            var commonKeywords = sourceKeywords.Intersect(targetKeywords, StringComparer.OrdinalIgnoreCase).ToList();

            if (commonKeywords.Any() && sourceKeywords.Any())
            {
                var keywordScore = (double)commonKeywords.Count / Math.Max(sourceKeywords.Count, targetKeywords.Count);
                if (keywordScore >= 0.5)
                {
                    scores.Add((keywordScore * 0.65, "Keyword Match", $"Names share keywords: {string.Join(", ", commonKeywords)}"));
                }
            }
        }

        if (!scores.Any())
        {
            return new SimilarityResult { Score = 0, MatchType = "No Match", Reason = "No matching criteria found" };
        }

        // Return the best match
        var bestMatch = scores.OrderByDescending(s => s.score).First();
        return new SimilarityResult
        {
            Score = bestMatch.score,
            MatchType = bestMatch.type,
            Reason = bestMatch.reason
        };
    }

    private double CalculateLevenshteinSimilarity(string s1, string s2)
    {
        if (string.IsNullOrEmpty(s1) || string.IsNullOrEmpty(s2))
            return 0;

        s1 = s1.ToLowerInvariant();
        s2 = s2.ToLowerInvariant();

        int distance = LevenshteinDistance(s1, s2);
        int maxLength = Math.Max(s1.Length, s2.Length);

        return 1.0 - ((double)distance / maxLength);
    }

    private int LevenshteinDistance(string s1, string s2)
    {
        int[,] d = new int[s1.Length + 1, s2.Length + 1];

        for (int i = 0; i <= s1.Length; i++)
            d[i, 0] = i;
        for (int j = 0; j <= s2.Length; j++)
            d[0, j] = j;

        for (int i = 1; i <= s1.Length; i++)
        {
            for (int j = 1; j <= s2.Length; j++)
            {
                int cost = (s2[j - 1] == s1[i - 1]) ? 0 : 1;
                d[i, j] = Math.Min(Math.Min(d[i - 1, j] + 1, d[i, j - 1] + 1), d[i - 1, j - 1] + cost);
            }
        }

        return d[s1.Length, s2.Length];
    }

    private List<string> ExtractWords(string text)
    {
        if (string.IsNullOrEmpty(text))
            return new List<string>();

        // Split by non-alphanumeric characters
        return Regex.Split(text, @"[^a-zA-Z0-9]+")
            .Where(w => !string.IsNullOrWhiteSpace(w) && w.Length > 1)
            .ToList();
    }

    private List<string> ExtractKeywords(string text)
    {
        if (string.IsNullOrEmpty(text))
            return new List<string>();

        // Common stop words to ignore
        var stopWords = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "a", "an", "and", "the", "or", "for", "of", "in", "on", "at", "to", "is", "are", "was", "were",
            "with", "from", "by", "as", "it", "this", "that", "these", "those"
        };

        return Regex.Split(text.ToLowerInvariant(), @"[^a-zA-Z0-9]+")
            .Where(w => !string.IsNullOrWhiteSpace(w) && w.Length > 2 && !stopWords.Contains(w))
            .Distinct()
            .ToList();
    }

    private List<(int sourceStandardId, int targetStandardId)> GetStandardPairs(MatchingOptions options, List<byte> allStandardIds)
    {
        var pairs = new List<(int, int)>();

        if (options.SourceStandardId.HasValue && options.TargetStandardId.HasValue)
        {
            // Specific pair
            pairs.Add((options.SourceStandardId.Value, options.TargetStandardId.Value));
        }
        else if (options.SourceStandardId.HasValue)
        {
            // Source to all others
            foreach (var targetId in allStandardIds.Where(id => id != options.SourceStandardId.Value))
            {
                pairs.Add((options.SourceStandardId.Value, (int)targetId));
            }
        }
        else
        {
            // All pairs
            for (int i = 0; i < allStandardIds.Count; i++)
            {
                for (int j = i + 1; j < allStandardIds.Count; j++)
                {
                    pairs.Add((allStandardIds[i], allStandardIds[j]));
                }
            }
        }

        return pairs;
    }
}

public class MatchingOptions
{
    public int? SourceStandardId { get; set; }
    public int? TargetStandardId { get; set; }
    public double MinimumConfidence { get; set; } = 0.7;
    public int MaxResults { get; set; } = 1000;
    public bool UseExactMatch { get; set; } = true;
    public bool UseNameMatch { get; set; } = true;
    public bool UseFuzzyMatch { get; set; } = true;
    public bool UseDescriptionMatch { get; set; } = true;
    public bool UsePartialMatch { get; set; } = true;
    public bool UseKeywordMatch { get; set; } = true;
}

public class MatchingReport
{
    public MatchingOptions Options { get; set; } = new();
    public List<CodeMatch> PotentialMatches { get; set; } = new();
    public int TotalMatches { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public double DurationSeconds => (EndTime - StartTime).TotalSeconds;
}

public class CodeMatch
{
    public ClassificationCode SourceCode { get; set; } = null!;
    public ClassificationCode TargetCode { get; set; } = null!;
    public double ConfidenceScore { get; set; }
    public string MatchType { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
}

public class SimilarityResult
{
    public double Score { get; set; }
    public string MatchType { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
}
