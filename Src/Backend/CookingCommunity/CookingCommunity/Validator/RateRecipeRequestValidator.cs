using CookingCommunity.DTO.Request;
using FluentValidation;

namespace CookingCommunity.Validator
{
    public class RateRecipeRequestValidator : AbstractValidator<RateRecipeRequestDto>
    {
        public RateRecipeRequestValidator()
        {
            RuleFor(x => x.RecipeId)
                .GreaterThan(0).WithMessage("Recipe ID không hợp lệ");

            RuleFor(x => x.Score)
                .InclusiveBetween(1, 5).WithMessage("Điểm đánh giá phải từ 1 đến 5 sao");

            RuleFor(x => x.Review)
                .MaximumLength(1000).WithMessage("Nhận xét không được vượt quá 1000 ký tự")
                .When(x => x.Review != null);
        }
    }
}