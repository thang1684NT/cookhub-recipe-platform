using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace CookingCommunity.Models
{
    [Table("recipe_embeddings")]
    public class RecipeEmbedding : BaseModel
    {
        [PrimaryKey("recipe_id", false)]
        public int RecipeId { get; set; }

        [Column("title")]
        public string? Title { get; set; }

        [Column("ingredients")]
        public string? Ingredients { get; set; }

        [Column("instructions")]
        public string? Instructions { get; set; }

        [Column("embedding")]
        public float[] Embedding { get; set; } = [];
    }
}
