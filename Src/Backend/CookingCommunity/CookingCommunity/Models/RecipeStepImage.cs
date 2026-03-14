using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class RecipeStepImage
{
    public int Id { get; set; }

    public int StepId { get; set; }

    public string ImageUrl { get; set; } = null!;

    public string? Caption { get; set; }

    public int? DisplayOrder { get; set; }

    public virtual RecipeStep Step { get; set; } = null!;
}
