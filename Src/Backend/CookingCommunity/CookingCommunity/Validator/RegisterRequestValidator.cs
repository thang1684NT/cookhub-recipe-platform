using CookingCommunity.DTO.Request;
using FluentValidation;

namespace CookingCommunity.Validator
{
    public class RegisterRequestValidator : AbstractValidator<RegisterRequestDto>
    {
        public RegisterRequestValidator()
        {
            RuleFor(x => x.Username)
                .NotEmpty().WithMessage("Tên đăng nhập là bắt buộc")
                .Length(3, 50).WithMessage("Tên đăng nhập phải từ 3 đến 50 ký tự")
                .Matches("^[a-zA-Z0-9_]+$").WithMessage("Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới");

            RuleFor(x => x.Email)
                .NotEmpty().WithMessage("Email là bắt buộc")
                .EmailAddress().WithMessage("Định dạng email không hợp lệ")
                .MaximumLength(100).WithMessage("Email không được vượt quá 100 ký tự");

            RuleFor(x => x.Password)
                .NotEmpty().WithMessage("Mật khẩu là bắt buộc")
                .MinimumLength(8).WithMessage("Mật khẩu phải có ít nhất 8 ký tự")
                .Matches("[A-Z]").WithMessage("Mật khẩu phải chứa ít nhất một chữ cái viết hoa")
                .Matches("[a-z]").WithMessage("Mật khẩu phải chứa ít nhất một chữ cái viết thường")
                .Matches("[0-9]").WithMessage("Mật khẩu phải chứa ít nhất một chữ số")
                .Matches("[^a-zA-Z0-9]").WithMessage("Mật khẩu phải chứa ít nhất một ký tự đặc biệt");

            RuleFor(x => x.ConfirmPassword)
                .NotEmpty().WithMessage("Xác nhận mật khẩu là bắt buộc")
                .Equal(x => x.Password).WithMessage("Mật khẩu không khớp");

            RuleFor(x => x.FullName)
                .NotEmpty().WithMessage("Họ và tên là bắt buộc")
                .MaximumLength(100).WithMessage("Họ và tên không được vượt quá 100 ký tự")
                .Matches(@"^[a-zA-ZÀ-ỹ\s]+$").WithMessage("Họ và tên chỉ được chứa chữ cái và khoảng trắng (có thể bao gồm tiếng Việt)");

            RuleFor(x => x.Gender)
                .Must(g => g == null || new[] { "MALE", "FEMALE", "OTHER" }.Contains(g.ToUpper()))
                .WithMessage("Giới tính phải là MALE, FEMALE hoặc OTHER");

            RuleFor(x => x.DateOfBirth)
                .LessThan(DateTime.Now).WithMessage("Ngày sinh phải là ngày trong quá khứ")
                .When(x => x.DateOfBirth.HasValue);

            RuleFor(x => x.Bio)
                .MaximumLength(500).WithMessage("Tiểu sử không được vượt quá 500 ký tự");
        }
    }
}