using FluentValidation;
using CookingCommunity.DTO.Request;

namespace CookingCommunity.Validators
{
    public class ChangePasswordRequestValidator : AbstractValidator<ChangePasswordRequestDto>
    {
        public ChangePasswordRequestValidator()
        {
            RuleFor(x => x.CurrentPassword)
                .NotEmpty().WithMessage("Mật khẩu hiện tại không được để trống");

            RuleFor(x => x.NewPassword)
                .NotEmpty().WithMessage("Mật khẩu mới không được để trống")
                .MinimumLength(8).WithMessage("Mật khẩu phải có ít nhất 8 ký tự")
                .Matches("[A-Z]").WithMessage("Mật khẩu phải chứa ít nhất một chữ cái in hoa")
                .Matches("[a-z]").WithMessage("Mật khẩu phải chứa ít nhất một chữ cái thường")
                .Matches("[0-9]").WithMessage("Mật khẩu phải chứa ít nhất một chữ số")
                .Matches("[^a-zA-Z0-9]").WithMessage("Mật khẩu phải chứa ít nhất một ký tự đặc biệt");

            RuleFor(x => x.ConfirmPassword)
                .Equal(x => x.NewPassword).WithMessage("Mật khẩu xác nhận không khớp");
        }
    }
}
