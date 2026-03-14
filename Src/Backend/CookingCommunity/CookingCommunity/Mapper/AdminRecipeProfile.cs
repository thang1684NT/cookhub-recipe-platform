using AutoMapper;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;
using System.Text.RegularExpressions;

namespace CookingCommunity.Mapper
{
    // AdminRecipeProfile.cs
    // AdminRecipeProfile.cs
    public class AdminRecipeProfile : Profile
    {
        public AdminRecipeProfile()
        {
            CreateMap<Recipe, RecipeAdminResponse>()
                .ForMember(dest => dest.AuthorUsername, opt => opt.MapFrom(src => src.Author.Username))
                .ForMember(dest => dest.AuthorAvatar, opt => opt.MapFrom(src => src.Author.AvatarUrl))
                .ForMember(dest => dest.LikeCount, opt => opt.Ignore())
                .ForMember(dest => dest.CommentCount, opt => opt.Ignore())
                .ForMember(dest => dest.ReportCount, opt => opt.Ignore());

            CreateMap<Recipe, RecipeDetailResponse>()
                .ForMember(dest => dest.AuthorUsername, opt => opt.MapFrom(src => src.Author.Username))
                .ForMember(dest => dest.Ingredients, opt => opt.MapFrom(src => src.RecipeIngredients))
                .ForMember(dest => dest.Steps, opt => opt.MapFrom(src => src.RecipeSteps));

            CreateMap<RecipeIngredient, IngredientResponse>()
                .ForMember(dest => dest.Name, opt => opt.MapFrom(src => src.IngredientName))
                .ForMember(dest => dest.Quantity, opt => opt.MapFrom(src => src.Quantity))
                .ForMember(dest => dest.Unit, opt => opt.MapFrom(src => src.Unit));

            CreateMap<RecipeStep, StepResponse>()
                .ForMember(dest => dest.ImageUrl, opt => opt.MapFrom(src =>
                    src.RecipeStepImages.OrderBy(si => si.DisplayOrder).FirstOrDefault() != null
                        ? src.RecipeStepImages.OrderBy(si => si.DisplayOrder).First().ImageUrl
                        : null));
            CreateMap<Approval, ApprovalResponse>()
      .ForMember(dest => dest.ModeratorName, opt => opt.MapFrom(src => src.Moderator.Username))
      .ForMember(dest => dest.RecipeTitle, opt => opt.MapFrom(src => src.Recipe.Title))
      .ForMember(dest => dest.Action, opt => opt.MapFrom(src =>
          src.Reason != null && src.Reason.Contains("[HIDDEN") ? "HIDDEN" : src.Action
      ));


            CreateMap<Report, ReportResponse>()
    .ForMember(dest => dest.ReporterUsername, opt => opt.MapFrom(src => src.Reporter.Username))
    .ForMember(dest => dest.Reason, opt => opt.MapFrom(src => src.Reason))
    .ForMember(dest => dest.Status, opt => opt.MapFrom(src => src.Status))
    .ForMember(dest => dest.CreatedAt, opt => opt.MapFrom(src => src.CreatedAt))
            .ForMember(dest => dest.HandledByUsername, opt => opt.MapFrom(src =>
        src.HandledByNavigation != null ? src.HandledByNavigation.Username : null));




        }
    }
}
