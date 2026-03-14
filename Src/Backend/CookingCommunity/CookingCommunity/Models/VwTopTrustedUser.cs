using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class VwTopTrustedUser
{
    public int Id { get; set; }

    public string Username { get; set; } = null!;

    public string? FullName { get; set; }

    public string? AvatarUrl { get; set; }

    public string? Level { get; set; }

    public int? TrustScore { get; set; }

    public int? TotalRecipes { get; set; }

    public int? TotalFavorites { get; set; }

    public int? TotalFollowers { get; set; }
}
