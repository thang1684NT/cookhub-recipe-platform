using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class RecipeStep
{
    public int Id { get; set; }

    public int RecipeId { get; set; }

    public int StepNumber { get; set; }

    public string? Title { get; set; }

    public int? EstimatedTime { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? Description { get; set; }

    public virtual Recipe Recipe { get; set; } = null!;

    public virtual ICollection<RecipeStepImage> RecipeStepImages { get; set; } = new List<RecipeStepImage>();
}
