using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class Comment
{
    public int Id { get; set; }

    public int RecipeId { get; set; }

    public int UserId { get; set; }

    public int? ParentId { get; set; }

    public DateTime? CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? Content { get; set; }

    public virtual ICollection<Comment> InverseParent { get; set; } = new List<Comment>();

    public virtual Comment? Parent { get; set; }

    public virtual Recipe Recipe { get; set; } = null!;

    public virtual User User { get; set; } = null!;
}
