using CookingCommunity.Controllers;
using CookingCommunity.Data;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Controllers
{
    [Route("api/tags")]
    [ApiController]
    public class TagsController : ApiBaseController<TagsController>
    {
        private readonly CookingCommunityContext _context;

        public TagsController(ILogger<TagsController> logger, CookingCommunityContext context) : base(logger)
        {
            _context = context;
        }

        [HttpGet]
        [AllowAnonymous]
        public Task<IActionResult> GetTags()
        {
            return SafeAction(async () =>
            {
                var tags = await _context.Tags
                    .AsNoTracking()
                    .OrderBy(t => t.Name)
                    .Select(t => new TagDto { Id = t.Id, Name = t.Name })
                    .ToListAsync();

                return ApiResponse<List<TagDto>>.Success(tags, "Tags retrieved successfully");
            });
        }
    }
}
