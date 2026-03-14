using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class LoginStreak
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public DateOnly LoginDate { get; set; }

    public int StreakCount { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual User User { get; set; } = null!;
}
