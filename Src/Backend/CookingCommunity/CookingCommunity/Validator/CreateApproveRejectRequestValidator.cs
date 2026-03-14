using CookingCommunity.DTO.Request;
using FluentValidation;

public class CreateApproveRejectRequestValidator : AbstractValidator<CreateApproveRejectRequest>
{
    public CreateApproveRejectRequestValidator()
    {
        RuleFor(x => x.Reason)
            .NotEmpty().WithMessage("Lý do là bắt buộc")
            .MaximumLength(255).WithMessage("Lý do không quá 255 ký tự");
    }
}