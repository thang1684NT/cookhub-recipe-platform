using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class RecipeIngredient
{
    public int Id { get; set; }

    public int RecipeId { get; set; }

    public string IngredientName { get; set; } = null!;

    public string? Quantity { get; set; }

    public string? Unit { get; set; }

    public int? DisplayOrder { get; set; }

    public virtual Recipe Recipe { get; set; } = null!;
}
