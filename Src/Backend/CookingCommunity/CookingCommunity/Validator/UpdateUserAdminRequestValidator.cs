using CookingCommunity.DTO.Request;
using FluentValidation;

namespace CookingCommunity.Validator
{
    public class UpdateUserAdminRequestValidator : AbstractValidator<UpdateUserAdminRequest>
    {

        public UpdateUserAdminRequestValidator()
        {
            RuleFor(x => x.RoleName)
                .Must(r => r == null || new[] { "USER", "MODERATOR", "ADMIN" }.Contains(r))
                .WithMessage("Role phải là USER, MODERATOR hoặc ADMIN");

            RuleFor(x => x.Status)
                .Must(s => s == null || new[] { "ACTIVE", "INACTIVE", "BANNED" }.Contains(s))
                .WithMessage("Status phải là ACTIVE, INACTIVE hoặc BANNED");

            RuleFor(x => x.TrustScore)
                .InclusiveBetween(0, 1000)
                .When(x => x.TrustScore.HasValue)
                .WithMessage("TrustScore phải từ 0 đến 1000");
        }
    }
}
