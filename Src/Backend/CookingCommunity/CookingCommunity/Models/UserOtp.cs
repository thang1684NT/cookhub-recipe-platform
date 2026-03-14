using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class UserOtp
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public string OtpCode { get; set; } = null!;

    public string? Purpose { get; set; }

    public DateTime? CreatedAt { get; set; }

    public DateTime ExpiresAt { get; set; }

    public bool? IsUsed { get; set; }

    public virtual User User { get; set; } = null!;
}
