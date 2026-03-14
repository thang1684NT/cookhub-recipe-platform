using System;
using System.Collections.Generic;

namespace CookingCommunity.DTO.Response
{
    public class FavoriteListResult
    {
        public List<RecipeDto> Recipes { get; set; } = new();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages => PageSize <= 0 ? 0 : (int)Math.Ceiling(TotalCount / (double)PageSize);
    }
}
