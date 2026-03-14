using CookingCommunity.DTO.Request;
using FluentValidation;

namespace CookingCommunity.Validator
{
    public class UpdateProfileRequestValidator : AbstractValidator<UpdateProfileRequestDto>
    {
        public UpdateProfileRequestValidator()
        {
            RuleFor(x => x.FullName)
                .NotEmpty().WithMessage("Họ và tên là bắt buộc")
                .MaximumLength(100).WithMessage("Họ và tên không được vượt quá 100 ký tự")
                .Matches(@"^[a-zA-ZÀ-ỹ\s]+$").WithMessage("Họ và tên chỉ được chứa chữ cái và khoảng trắng (có thể bao gồm tiếng Việt)");

            RuleFor(x => x.Username)
                .MinimumLength(3).WithMessage("Tên đăng nhập phải có ít nhất 3 ký tự")
                .MaximumLength(50).WithMessage("Tên đăng nhập không được vượt quá 50 ký tự")
                .Matches(@"^[a-zA-Z0-9_]+$").WithMessage("Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới")
                .When(x => !string.IsNullOrEmpty(x.Username));

            RuleFor(x => x.Gender)
                .Must(g => string.IsNullOrEmpty(g) || g == "MALE" || g == "FEMALE" || g == "OTHER")
                .WithMessage("Giới tính phải là MALE, FEMALE hoặc OTHER")
                .When(x => !string.IsNullOrEmpty(x.Gender));

            RuleFor(x => x.Bio)
                .MaximumLength(500).WithMessage("Tiểu sử không được vượt quá 500 ký tự")
                .When(x => !string.IsNullOrEmpty(x.Bio));

            RuleFor(x => x.AvatarUrl)
                .MaximumLength(255).WithMessage("URL ảnh đại diện không được vượt quá 255 ký tự")
                .When(x => !string.IsNullOrEmpty(x.AvatarUrl));
        }
    }
}
