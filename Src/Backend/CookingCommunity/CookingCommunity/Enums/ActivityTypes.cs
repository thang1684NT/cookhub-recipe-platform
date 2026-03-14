namespace CookingCommunity.Enums
{
    public static class ActivityTypes
    {
        public const string RECIPE_CREATED = "RECIPE_CREATED";
        public const string RECIPE_UPDATED = "RECIPE_UPDATED";
        public const string RECIPE_DELETED = "RECIPE_DELETED";
        public const string RECIPE_FAVORITED = "RECIPE_FAVORITED";
        public const string RECIPE_UNFAVORITED = "RECIPE_UNFAVORITED";
        public const string RECIPE_APPROVED = "RECIPE_APPROVED";
        public const string RECIPE_REJECTED = "RECIPE_REJECTED";
        public const string FOLLOWED_USER = "FOLLOWED_USER";
        public const string UNFOLLOWED_USER = "UNFOLLOWED_USER";
        public const string COMMENT_ADDED = "COMMENT_ADDED";
        public const string COMMENT_DELETED = "COMMENT_DELETED";
        public const string RATING_GIVEN = "RATING_GIVEN";
        public const string RATING_UPDATED = "RATING_UPDATED";
    }

    public static class TargetTypes
    {
        public const string RECIPE = "RECIPE";
        public const string USER = "USER";
        public const string COMMENT = "COMMENT";
        public const string RATING = "RATING";
    }
}
