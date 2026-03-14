using CookingCommunity.DTO.Request;
using FluentValidation;

namespace CookingCommunity.Validator
{
    public class UpdateRecipeRequestValidator : AbstractValidator<UpdateRecipeRequestDto>
    {
        public UpdateRecipeRequestValidator()
        {
            RuleFor(x => x.Title)
                .MaximumLength(255).WithMessage("Tiêu đề không được vượt quá 255 ký tự")
                .When(x => !string.IsNullOrEmpty(x.Title));

            RuleFor(x => x.Description)
                .MaximumLength(5000).WithMessage("Mô tả không được vượt quá 5000 ký tự")
                .When(x => !string.IsNullOrEmpty(x.Description));

            RuleFor(x => x.CookingTime)
                .GreaterThan(0).WithMessage("Thời gian nấu phải lớn hơn 0")
                .When(x => x.CookingTime.HasValue);

            RuleFor(x => x.ServingSize)
                .GreaterThan(0).WithMessage("Khẩu phần ăn phải lớn hơn 0")
                .When(x => x.ServingSize.HasValue);

            RuleFor(x => x.Difficulty)
                .Must(d => d == null || new[] { "EASY", "MEDIUM", "HARD" }.Contains(d.ToUpper()))
                .WithMessage("Độ khó phải là EASY, MEDIUM hoặc HARD");

            RuleForEach(x => x.Ingredients)
                .SetValidator(new IngredientDtoValidator())
                .When(x => x.Ingredients != null && x.Ingredients.Any());

            RuleForEach(x => x.Steps)
                .SetValidator(new StepDtoValidator())
                .When(x => x.Steps != null && x.Steps.Any());
        }
    }
}