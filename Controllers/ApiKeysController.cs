using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using ClassMap.Models;
using ClassMap.Services;

namespace ClassMap.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ApiKeysController : ControllerBase
    {
        private readonly ApiKeyService _apiKeyService;

        public ApiKeysController(ApiKeyService apiKeyService)
        {
            _apiKeyService = apiKeyService;
        }

        [HttpPost]
        public async Task<ActionResult<ApiKey>> CreateApiKey([FromBody] string owner)
        {
            var apiKey = await _apiKeyService.CreateApiKey(owner);
            return Ok(apiKey);
        }
    }
}
