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
    public class ItemsController : ControllerBase
    {
        private readonly ClassificationMappingContext _context;

        public ItemsController(ClassificationMappingContext context)
        {
            _context = context;
        }

        // GET: api/Items
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Item>>> GetItems()
        {
            return await _context.Items.ToListAsync();
        }

        // GET: api/Items/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Item>> GetItem(short id)
        {
            var item = await _context.Items.FindAsync(id);

            if (item == null)
            {
                return NotFound();
            }

            return item;
        }

        // GET: api/Items/5/mappings
        [HttpGet("{id}/mappings")]
        public async Task<ActionResult<object>> GetItemMappings(short id)
        {
            var item = await _context.Items.FindAsync(id);
            if (item == null)
            {
                return NotFound(new { message = "Item not found" });
            }

            var crosswalks = await _context.Crosswalks
                .Where(c => c.ItemID == id)
                .OrderBy(c => c.SourceSystem)
                .ThenBy(c => c.TargetSystem)
                .ToListAsync();

            var standards = await _context.Standards.ToDictionaryAsync(s => s.StandardID, s => s);
            var allCodes = await _context.ClassificationCodes.ToDictionaryAsync(c => c.ClassificationCodeID, c => c);

            var mappings = crosswalks.Select(cw => new
            {
                crosswalkId = cw.CrosswalkID,
                sourceSystem = new
                {
                    id = cw.SourceSystem,
                    name = standards.ContainsKey(cw.SourceSystem) ? standards[cw.SourceSystem].StandardName : "Unknown",
                    standardNumber = standards.ContainsKey(cw.SourceSystem) ? standards[cw.SourceSystem].StandardNumberDated : "Unknown"
                },
                sourceCode = cw.SourceID.HasValue && allCodes.ContainsKey(cw.SourceID.Value) ? new
                {
                    id = cw.SourceID.Value,
                    code = allCodes[cw.SourceID.Value].Code,
                    name = allCodes[cw.SourceID.Value].Name,
                    description = allCodes[cw.SourceID.Value].Description
                } : null,
                targetSystem = new
                {
                    id = cw.TargetSystem,
                    name = standards.ContainsKey(cw.TargetSystem) ? standards[cw.TargetSystem].StandardName : "Unknown",
                    standardNumber = standards.ContainsKey(cw.TargetSystem) ? standards[cw.TargetSystem].StandardNumberDated : "Unknown"
                },
                targetCode = cw.TargetID.HasValue && allCodes.ContainsKey(cw.TargetID.Value) ? new
                {
                    id = cw.TargetID.Value,
                    code = allCodes[cw.TargetID.Value].Code,
                    name = allCodes[cw.TargetID.Value].Name,
                    description = allCodes[cw.TargetID.Value].Description
                } : null,
                relationshipType = cw.RelationshipType,
                notes = cw.Notes,
                addedDate = cw.AddedDate
            }).ToList();

            // Group by standard to show all codes from each standard
            var byStandard = mappings
                .SelectMany(m => new[]
                {
                    new { standardId = m.sourceSystem.id, standardName = m.sourceSystem.name, standardNumber = m.sourceSystem.standardNumber, code = m.sourceCode },
                    new { standardId = m.targetSystem.id, standardName = m.targetSystem.name, standardNumber = m.targetSystem.standardNumber, code = m.targetCode }
                })
                .Where(x => x.code != null)
                .GroupBy(x => new { x.standardId, x.standardName, x.standardNumber })
                .Select(g => new
                {
                    standardId = g.Key.standardId,
                    standardName = g.Key.standardName,
                    standardNumber = g.Key.standardNumber,
                    codes = g.Select(x => x.code).DistinctBy(c => c.id).ToList()
                })
                .OrderBy(x => x.standardId)
                .ToList();

            return new
            {
                item = new
                {
                    id = item.ItemID,
                    name = item.ItemName
                },
                totalMappings = crosswalks.Count,
                mappingsByStandard = byStandard,
                allMappings = mappings
            };
        }

        // PUT: api/Items/5
        [HttpPut("{id}")]
        public async Task<IActionResult> PutItem(int id, Item item)
        {
            if (id != item.ItemID)
            {
                return BadRequest();
            }

            _context.Entry(item).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!ItemExists(id))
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

        // POST: api/Items
        [HttpPost]
        public async Task<ActionResult<Item>> PostItem(Item item)
        {
            _context.Items.Add(item);
            await _context.SaveChangesAsync();

            return CreatedAtAction("GetItem", new { id = item.ItemID }, item);
        }

        // DELETE: api/Items/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteItem(int id)
        {
            var item = await _context.Items.FindAsync(id);
            if (item == null)
            {
                return NotFound();
            }

            _context.Items.Remove(item);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool ItemExists(int id)
        {
            return _context.Items.Any(e => e.ItemID == id);
        }
    }
}
