using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class Rating
{
    public int Id { get; set; }

    public int RecipeId { get; set; }

    public int UserId { get; set; }

    public int Score { get; set; }

    public DateTime? CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? Review { get; set; }

    public virtual Recipe Recipe { get; set; } = null!;

    public virtual User User { get; set; } = null!;
}
