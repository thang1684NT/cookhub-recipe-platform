using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class VwUserActivitySummary
{
    public int UserId { get; set; }

    public string Username { get; set; } = null!;

    public int? TrustScore { get; set; }

    public string? Level { get; set; }

    public int? RecipesApproved { get; set; }

    public int? RecipesRejected { get; set; }

    public int? FavoritesReceived { get; set; }

    public int? Violations { get; set; }

    public int? LoginStreaks { get; set; }

    public int? TotalPointsEarned { get; set; }
}
