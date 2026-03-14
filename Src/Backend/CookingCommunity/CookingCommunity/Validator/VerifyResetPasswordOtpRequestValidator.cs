using FluentValidation;
using CookingCommunity.DTO.Request;

namespace CookingCommunity.Validators
{
    public class VerifyResetPasswordOtpRequestValidator : AbstractValidator<VerifyResetPasswordOtpRequestDto>
    {
        public VerifyResetPasswordOtpRequestValidator()
        {
            RuleFor(x => x.Email)
                .NotEmpty().WithMessage("Email là bắt buộc")
                .EmailAddress().WithMessage("Định dạng email không hợp lệ");

            RuleFor(x => x.OtpCode)
                .NotEmpty().WithMessage("Mã OTP là bắt buộc")
                .Length(6).WithMessage("Mã OTP phải có 6 chữ số");

            RuleFor(x => x.NewPassword)
                .NotEmpty().WithMessage("Mật khẩu mới là bắt buộc")
                .MinimumLength(8).WithMessage("Mật khẩu phải có ít nhất 8 ký tự")
                .Matches("[A-Z]").WithMessage("Mật khẩu phải chứa ít nhất một chữ cái viết hoa")
                .Matches("[a-z]").WithMessage("Mật khẩu phải chứa ít nhất một chữ cái viết thường")
                .Matches("[0-9]").WithMessage("Mật khẩu phải chứa ít nhất một chữ số")
                .Matches("[^a-zA-Z0-9]").WithMessage("Mật khẩu phải chứa ít nhất một ký tự đặc biệt");

            RuleFor(x => x.ConfirmPassword)
                .Equal(x => x.NewPassword).WithMessage("Mật khẩu không khớp");
        }
    }
}