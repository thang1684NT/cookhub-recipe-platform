using CookingCommunity.Models;

namespace CookingCommunity.Interfaces
{
    public interface ICountryRepository
    {
        Task<List<Country>> GetAllCountriesAsync();
        Task<Country?> GetCountryByIdAsync(int id);
        Task<Country?> GetCountryByNameAsync(string name);
        Task<Country> AddCountryAsync(Country country);
        Task<bool> UpdateCountryAsync(Country country);
        Task<bool> DeleteCountryAsync(int id);
    }
}
