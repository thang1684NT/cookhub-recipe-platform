using CookingCommunity.Data;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Interfaces;
using CookingCommunity.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CookingCommunity.Controllers
{
    [Route("api/countries")]
    [ApiController]
    public class CountryController : ApiBaseController<CountryController>
    {
        private readonly CookingCommunityContext _context;
        private readonly ICountryRepository _countryRepository;

        public CountryController(
            ILogger<CountryController> logger, 
            CookingCommunityContext context,
            ICountryRepository countryRepository) : base(logger)
        {
            _context = context;
            _countryRepository = countryRepository;
        }

      
        [HttpGet]
        [AllowAnonymous]
        public Task<IActionResult> GetCountries()
        {
            return SafeAction(async () =>
            {
                var countries = await _context.Countries
                    .OrderBy(c => c.Name)
                    .Select(c => new CountryDto
                    {
                        Id = c.Id,
                        Name = c.Name,
                        Code = c.Code
                    })
                    .ToListAsync();

                return ApiResponse<List<CountryDto>>.Success(countries, "Countries retrieved successfully");
            });
        }

        [HttpPost]
        [Authorize]
        public Task<IActionResult> CreateCountry([FromBody] CreateCountryRequest request)
        {
            return SafeAction(async () =>
            {
                var existing = await _countryRepository.GetCountryByNameAsync(request.Name);
                if (existing != null)
                {
                    return ApiResponse<CountryDto>.Fail("Quốc gia đã tồn tại", 400);
                }

                var country = new Country
                {
                    Name = request.Name.Trim(),
                    Code = request.Code?.Trim()?.ToUpper()
                };

                var created = await _countryRepository.AddCountryAsync(country);

                var dto = new CountryDto
                {
                    Id = created.Id,
                    Name = created.Name,
                    Code = created.Code
                };

                return ApiResponse<CountryDto>.Success(dto, "Tạo quốc gia thành công");
            });
        }
    }
}

