using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class Report
{
    public int Id { get; set; }

    public int ReporterId { get; set; }

    public string TargetType { get; set; } = null!;

    public int TargetId { get; set; }

    public string Reason { get; set; } = null!;

    public string? Status { get; set; }

    public int? HandledBy { get; set; }

    public string? HandledReason { get; set; }

    public DateTime? CreatedAt { get; set; }

    public DateTime? HandledAt { get; set; }

    public string? DescriptionTemp { get; set; }

    public virtual User? HandledByNavigation { get; set; }

    public virtual User Reporter { get; set; } = null!;
}
