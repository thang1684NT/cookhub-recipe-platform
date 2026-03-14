using CookingCommunity.DTO.Request;
using FluentValidation;

namespace CookingCommunity.Validator
{
    public class VerifyEmailRequestValidator : AbstractValidator<VerifyEmailRequestDto>
    {
        public VerifyEmailRequestValidator()
        {
            RuleFor(x => x.Email)
                .NotEmpty().WithMessage("Email là bắt buộc")
                .EmailAddress().WithMessage("Định dạng email không hợp lệ");

            RuleFor(x => x.OtpCode)
                .NotEmpty().WithMessage("Mã OTP là bắt buộc")
                .Length(6, 10).WithMessage("Mã OTP phải từ 6 đến 10 ký tự");
        }
    }
}