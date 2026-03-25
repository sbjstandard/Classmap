using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ClassMap.Models;
using Microsoft.AspNetCore.Authorization;

namespace ClassMap.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // Apply authorization to the entire controller
    public class CrosswalksController : ControllerBase
    {
        private readonly ClassificationMappingContext _context;

        public CrosswalksController(ClassificationMappingContext context)
        {
            _context = context;
        }

        // GET: api/Crosswalks
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Crosswalk>>> GetCrosswalks()
        {
            return await _context.Crosswalks.ToListAsync();
        }

        // GET: api/Crosswalks/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Crosswalk>> GetCrosswalk(int id)
        {
            var crosswalk = await _context.Crosswalks.FindAsync(id);

            if (crosswalk == null)
            {
                return NotFound();
            }

            return crosswalk;
        }

        // PUT: api/Crosswalks/5
        [HttpPut("{id}")]
        public async Task<IActionResult> PutCrosswalk(int id, Crosswalk crosswalk)
        {
            if (id != crosswalk.CrosswalkID)
            {
                return BadRequest();
            }

            _context.Entry(crosswalk).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!CrosswalkExists(id))
                {
                    return NotFound();
                }
                else
                {
                    throw;
                }
            }

            return NoContent();
        }

        // POST: api/Crosswalks
        [HttpPost]
        public async Task<ActionResult<Crosswalk>> PostCrosswalk(Crosswalk crosswalk)
        {
            _context.Crosswalks.Add(crosswalk);
            await _context.SaveChangesAsync();

            return CreatedAtAction("GetCrosswalk", new { id = crosswalk.CrosswalkID }, crosswalk);
        }

        // DELETE: api/Crosswalks/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCrosswalk(int id)
        {
            var crosswalk = await _context.Crosswalks.FindAsync(id);
            if (crosswalk == null)
            {
                return NotFound();
            }

            _context.Crosswalks.Remove(crosswalk);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // GET: api/Crosswalks/byCode/{codeId}
        // Returns distinct (SourceID, TargetID, RelationshipType) tuples that involve the given
        // ClassificationCode ID.  One row per unique combination — not one per Item — so the
        // response stays small even for codes mapped to thousands of items.
        [HttpGet("byCode/{codeId}")]
        public async Task<ActionResult<IEnumerable<object>>> GetCrosswalksByCode(short codeId)
        {
            var results = await _context.Crosswalks
                .Where(c => c.SourceID == codeId || c.TargetID == codeId)
                .Select(c => new
                {
                    c.SourceID,
                    c.TargetID,
                    c.RelationshipType
                })
                .Distinct()
                .ToListAsync();

            return Ok(results);
        }

        // GET: api/Crosswalks/pairs
        // Returns every unique pair of standards that has at least one crosswalk, with the count.
        // Useful for diagnosing which standard-to-standard mappings are present in the database.
        [HttpGet("pairs")]
        public async Task<ActionResult<object>> GetCrosswalkPairs()
        {
            var standards = await _context.Standards.ToListAsync();
            var standardsDict = standards.ToDictionary(s => s.StandardID, s => s);

            // GROUP BY in SQL — never loads individual crosswalk rows into memory
            var grouped = await _context.Crosswalks
                .GroupBy(cw => new { cw.SourceSystem, cw.TargetSystem })
                .Select(g => new
                {
                    SourceStandardID = g.Key.SourceSystem,
                    TargetStandardID = g.Key.TargetSystem,
                    Count = g.Count()
                })
                .ToListAsync();

            var pairs = grouped
                .Select(p => new
                {
                    p.SourceStandardID,
                    SourceStandard = standardsDict.ContainsKey(p.SourceStandardID)
                        ? standardsDict[p.SourceStandardID].StandardNumberDated
                        : p.SourceStandardID.ToString(),
                    p.TargetStandardID,
                    TargetStandard = standardsDict.ContainsKey(p.TargetStandardID)
                        ? standardsDict[p.TargetStandardID].StandardNumberDated
                        : p.TargetStandardID.ToString(),
                    p.Count
                })
                .OrderBy(p => p.SourceStandard)
                .ThenBy(p => p.TargetStandard)
                .ToList();

            return Ok(new { totalPairs = pairs.Count, pairs });
        }

        // GET: api/Crosswalks/duplicates
        // Returns groups of crosswalk rows that share the same (SourceID, TargetID) pair,
        // which is the root cause of repeated mappings appearing in the UI.
        [HttpGet("duplicates")]
        public async Task<ActionResult<object>> GetDuplicateCrosswalks()
        {
            var duplicates = await _context.Crosswalks
                .Where(c => c.SourceID != null && c.TargetID != null)
                .GroupBy(c => new { c.SourceID, c.TargetID })
                .Where(g => g.Count() > 1)
                .Select(g => new
                {
                    SourceID = g.Key.SourceID,
                    TargetID = g.Key.TargetID,
                    Count = g.Count(),
                    CrosswalkIDs = g.Select(c => c.CrosswalkID).ToList(),
                    ItemIDs = g.Select(c => c.ItemID).Distinct().ToList(),
                    RelationshipTypes = g.Select(c => c.RelationshipType).Distinct().ToList()
                })
                .OrderByDescending(g => g.Count)
                .ToListAsync();

            return Ok(new { totalDuplicateGroups = duplicates.Count, duplicates });
        }

        private bool CrosswalkExists(int id)
        {
            return _context.Crosswalks.Any(e => e.CrosswalkID == id);
        }
    }
}
