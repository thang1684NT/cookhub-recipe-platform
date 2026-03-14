using CookingCommunity.DTO.Response;

public class CustomRangeStatsResponseDto
{
    public List<GrowthItemDto> UserGrowth { get; set; } = new();
    public List<GrowthItemDto> RecipeGrowth { get; set; } = new();
    public List<ReportByTypeItemDto> ReportsByType { get; set; } = new();
    public List<RecipeApprovalItemDto> RecipeApprovals { get; set; } = new();

    public List<ReportStatusItemDto> ReportStatusByMonth { get; set; } = new();
}

public class GrowthItemDto
{
    public string Date { get; set; } = string.Empty;
    public int Count { get; set; }
}

public class ReportByTypeItemDto
{
    public string Date { get; set; } = string.Empty;
    public int UserReports { get; set; }
    public int RecipeReports { get; set; }
    public int CommentReports { get; set; }
}

public class RecipeApprovalItemDto
{
    public string Date { get; set; } = string.Empty;
    public int Approved { get; set; }
    public int Rejected { get; set; }
    public int Pending { get; set; } // ĐÃ THÊM DÒNG NÀY!

}



public class ReportStatusItemDto
{
    public string Date { get; set; } = string.Empty;
    public int Pending { get; set; }
    public int Reviewing { get; set; }
    public int Resolved { get; set; }
    public int Rejected { get; set; }
}