using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class Approval
{
    public int Id { get; set; }

    public int RecipeId { get; set; }

    public int ModeratorId { get; set; }

    public string Action { get; set; } = null!;

    public string? Reason { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual User Moderator { get; set; } = null!;

    public virtual Recipe Recipe { get; set; } = null!;
}
