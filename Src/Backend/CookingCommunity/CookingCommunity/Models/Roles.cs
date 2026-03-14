using System;
using System.Collections.Generic;

namespace CookingCommunity.Models;

public partial class Roles
{
    public int Id { get; set; }

    public string Name { get; set; } = null!;

    public string? Description { get; set; }
}
