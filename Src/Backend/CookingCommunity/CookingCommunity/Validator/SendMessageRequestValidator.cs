using FluentValidation;
using CookingCommunity.DTO.Request;

namespace CookingCommunity.Validator
{
    public class SendMessageRequestValidator : AbstractValidator<SendMessageRequest>
    {
        public SendMessageRequestValidator()
        {
            RuleFor(x => x.RecipientId)
                .GreaterThan(0).WithMessage("ID người nhận phải lớn hơn 0");

            RuleFor(x => x.Content)
                .NotEmpty().WithMessage("Nội dung tin nhắn là bắt buộc")
                .MaximumLength(5000).WithMessage("Nội dung tin nhắn không được vượt quá 5000 ký tự");
        }
    }
}