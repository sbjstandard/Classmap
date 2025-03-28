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
        public async Task<ActionResult<Crosswalk>> GetCrosswalk(short id)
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
        public async Task<IActionResult> PutCrosswalk(short id, Crosswalk crosswalk)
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
        public async Task<IActionResult> DeleteCrosswalk(short id)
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

        private bool CrosswalkExists(short id)
        {
            return _context.Crosswalks.Any(e => e.CrosswalkID == id);
        }
    }
}
