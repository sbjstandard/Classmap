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
    public class ClassificationCodesController : ControllerBase
    {
        private readonly ClassificationMappingContext _context;

        public ClassificationCodesController(ClassificationMappingContext context)
        {
            _context = context;
        }

        // GET: api/ClassificationCodes
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ClassificationCode>>> GetClassificationCodes()
        {
            return await _context.ClassificationCodes.ToListAsync();
        }

        // GET: api/ClassificationCodes/5
        [HttpGet("{id}")]
        public async Task<ActionResult<ClassificationCode>> GetClassificationCode(short id)
        {
            var classificationCode = await _context.ClassificationCodes.FindAsync(id);

            if (classificationCode == null)
            {
                return NotFound();
            }

            return classificationCode;
        }

        // PUT: api/ClassificationCodes/5
        [HttpPut("{id}")]
        public async Task<IActionResult> PutClassificationCode(short id, ClassificationCode classificationCode)
        {
            if (id != classificationCode.ClassificationCodeID)
            {
                return BadRequest();
            }

            _context.Entry(classificationCode).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!ClassificationCodeExists(id))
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

        // POST: api/ClassificationCodes
        [HttpPost]
        public async Task<ActionResult<ClassificationCode>> PostClassificationCode(ClassificationCode classificationCode)
        {
            _context.ClassificationCodes.Add(classificationCode);
            await _context.SaveChangesAsync();

            return CreatedAtAction("GetClassificationCode", new { id = classificationCode.ClassificationCodeID }, classificationCode);
        }

        // DELETE: api/ClassificationCodes/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteClassificationCode(short id)
        {
            var classificationCode = await _context.ClassificationCodes.FindAsync(id);
            if (classificationCode == null)
            {
                return NotFound();
            }

            _context.ClassificationCodes.Remove(classificationCode);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool ClassificationCodeExists(short id)
        {
            return _context.ClassificationCodes.Any(e => e.ClassificationCodeID == id);
        }

        // GET: api/ClassificationCodes/by-standard/5
        [HttpGet("by-standard/{standardId}")]
        public async Task<ActionResult<IEnumerable<ClassificationCode>>> GetByStandard(byte standardId)
        {
            return await _context.ClassificationCodes
                .Where(c => c.StandardID == standardId)
                .OrderBy(c => c.Code)
                .ToListAsync();
        }

        // GET: api/ClassificationCodes/FindByStandardAndCode
        [HttpGet("FindByStandardAndCode")]
        public async Task<ActionResult<short>> GetClassificationCodeID(byte standardID, string code)
        {
            var classificationCode = await _context.ClassificationCodes
                .Where(cc => cc.StandardID == standardID && cc.Code == code)
                .Select(cc => cc.ClassificationCodeID)
                .FirstOrDefaultAsync();

            if (classificationCode == default)
            {
                return NotFound();
            }

            return Ok(classificationCode);
        }

        // GET: api/ClassificationCodes/MapToStandard
        [HttpGet("MapToStandard")]
        public async Task<ActionResult<ClassificationCode>> MapToStandard(byte sourceStandardID, string sourceCode, byte targetStandardID)
        {
            // Find the source classification code
            var sourceClassificationCode = await _context.ClassificationCodes
                .FirstOrDefaultAsync(cc => cc.StandardID == sourceStandardID && cc.Code == sourceCode);

            if (sourceClassificationCode == null)
            {
                return NotFound("Source classification code not found.");
            }

            // Find the crosswalk entry for the source classification code
            var crosswalk = await _context.Crosswalks
                .FirstOrDefaultAsync(cw => cw.SourceID == sourceClassificationCode.ClassificationCodeID && cw.TargetSystem == targetStandardID);

            if (crosswalk == null)
            {
                return NotFound("Crosswalk entry not found.");
            }

            // Find the target classification code
            var targetClassificationCode = await _context.ClassificationCodes
                .FirstOrDefaultAsync(cc => cc.ClassificationCodeID == crosswalk.TargetID && cc.StandardID == targetStandardID);

            if (targetClassificationCode == null)
            {
                return NotFound("Target classification code not found.");
            }

            return Ok(targetClassificationCode);
        }

        // GET: api/ClassificationCodes/MapAllToStandard
        [HttpGet("MapAllToStandard")]
        public async Task<ActionResult<IEnumerable<ClassificationCodeMappingDTO>>> MapAllToStandard(byte sourceStandardID, byte targetStandardID)
        {
            // Find all source classification codes in the source standard
            var sourceClassificationCodes = await _context.ClassificationCodes
                .Where(cc => cc.StandardID == sourceStandardID)
                .ToListAsync();

            if (sourceClassificationCodes == null || !sourceClassificationCodes.Any())
            {
                return NotFound("No classification codes found in the source standard.");
            }

            // Find all crosswalk entries for the source classification codes
            var sourceClassificationCodeIDs = sourceClassificationCodes.Select(cc => cc.ClassificationCodeID).ToList();
            var crosswalks = await _context.Crosswalks
                .Where(cw => sourceClassificationCodeIDs.Contains(cw.SourceID.Value) && cw.TargetSystem == targetStandardID)
                .ToListAsync();

            if (crosswalks == null || !crosswalks.Any())
            {
                return NotFound("No crosswalk entries found for the source classification codes.");
            }

            // Find all target classification codes in the target standard
            var targetClassificationCodeIDs = crosswalks
                .Where(cw => cw.TargetID.HasValue)
                .Select(cw => cw.TargetID.Value)
                .ToList();
            var targetClassificationCodes = await _context.ClassificationCodes
                .Where(cc => targetClassificationCodeIDs.Contains(cc.ClassificationCodeID) && cc.StandardID == targetStandardID)
                .ToListAsync();

            if (targetClassificationCodes == null || !targetClassificationCodes.Any())
            {
                return NotFound("No classification codes found in the target standard.");
            }

            // Create a list of ClassificationCodeMappingDTO
            var mappings = crosswalks
                .Where(cw => cw.TargetID.HasValue)
                .Select(cw => new ClassificationCodeMappingDTO
                {
                    SourceCode = sourceClassificationCodes.FirstOrDefault(scc => scc.ClassificationCodeID == cw.SourceID)!,
                    TargetCode = targetClassificationCodes.FirstOrDefault(tcc => tcc.ClassificationCodeID == cw.TargetID)!
                })
                .ToList();

            return Ok(mappings);
        }
    }
}
