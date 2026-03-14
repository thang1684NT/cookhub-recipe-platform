using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class UserActivity
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public string ActivityType { get; set; } = null!;

    public string TargetType { get; set; } = null!;

    public int TargetId { get; set; }

    public string? Description { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual User User { get; set; } = null!;
}
