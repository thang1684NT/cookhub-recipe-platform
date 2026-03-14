using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace CookingCommunity.Models
{
    [Table("ingredient_embeddings")]
    public class IngredientEmbedding : BaseModel
    {
        [PrimaryKey("id", false)]
        public int Id { get; set; }

        [Column("ingredient_name")]
        public string IngredientName { get; set; } = string.Empty;

        [Column("embedding")]
        public float[] Embedding { get; set; } = [];
    }
}
