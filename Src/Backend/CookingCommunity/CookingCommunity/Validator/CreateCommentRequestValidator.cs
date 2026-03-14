using CookingCommunity.DTO.Request;
using FluentValidation;

namespace CookingCommunity.Validator
{
    public class CreateCommentRequestValidator : AbstractValidator<CreateCommentRequestDto>
    {
        public CreateCommentRequestValidator()
        {
            RuleFor(x => x.RecipeId)
                .GreaterThan(0).WithMessage("ID công thức phải lớn hơn 0");

            RuleFor(x => x.ParentId)
                .GreaterThan(0)
                .When(x => x.ParentId.HasValue)
                .WithMessage("ID bình luận cha phải lớn hơn 0 nếu được cung cấp");

            RuleFor(x => x.Content)
                .NotEmpty().WithMessage("Nội dung bình luận không được để trống")
                .MaximumLength(2000).WithMessage("Nội dung bình luận không được vượt quá 2000 ký tự");
        }
    }
}
