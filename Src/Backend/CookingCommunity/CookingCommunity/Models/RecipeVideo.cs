using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class RecipeVideo
{
    public int Id { get; set; }

    public int RecipeId { get; set; }

    public string VideoUrl { get; set; } = null!;

    public string? Description { get; set; }

    public virtual Recipe Recipe { get; set; } = null!;
}
