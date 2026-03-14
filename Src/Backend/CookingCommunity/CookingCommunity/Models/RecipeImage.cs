using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class RecipeImage
{
    public int Id { get; set; }

    public int RecipeId { get; set; }

    public string ImageUrl { get; set; } = null!;

    public bool? IsCover { get; set; }

    public int? DisplayOrder { get; set; }

    public virtual Recipe Recipe { get; set; } = null!;
}
