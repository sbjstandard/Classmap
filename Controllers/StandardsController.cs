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
    public class StandardsController : ControllerBase
    {
        private readonly ClassificationMappingContext _context;

        public StandardsController(ClassificationMappingContext context)
        {
            _context = context;
        }

        // GET: api/Standards
        [HttpGet, Authorize(Roles = "Customer")]
        public async Task<ActionResult<IEnumerable<Standard>>> GetStandards()
        {
            return await _context.Standards.ToListAsync();
        }

        // GET: api/Standards/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Standard>> GetStandard(byte id)
        {
            var standard = await _context.Standards.FindAsync(id);

            if (standard == null)
            {
                return NotFound();
            }

            return standard;
        }

        // PUT: api/Standards/5
        [HttpPut("{id}")]
        public async Task<IActionResult> PutStandard(byte id, Standard standard)
        {
            if (id != standard.StandardID)
            {
                return BadRequest();
            }

            _context.Entry(standard).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!StandardExists(id))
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

        // POST: api/Standards
        [HttpPost]
        public async Task<ActionResult<Standard>> PostStandard(Standard standard)
        {
            _context.Standards.Add(standard);
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                if (StandardExists((byte)standard.StandardID))
                {
                    return Conflict();
                }
                else
                {
                    throw;
                }
            }

            return CreatedAtAction("GetStandard", new { id = standard.StandardID }, standard);
        }

        // DELETE: api/Standards/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteStandard(byte id)
        {
            var standard = await _context.Standards.FindAsync(id);
            if (standard == null)
            {
                return NotFound();
            }

            _context.Standards.Remove(standard);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool StandardExists(byte id)
        {
            return _context.Standards.Any(e => e.StandardID == id);
        }
    }
}
