using CookingCommunity.DTO.Request;
using FluentValidation;

namespace CookingCommunity.Validator
{
    public class CreateRecipeRequestValidator : AbstractValidator<CreateRecipeRequestDto>
    {
        public CreateRecipeRequestValidator()
        {
            RuleFor(x => x.Title)
                .NotEmpty().WithMessage("Tiêu đề không được để trống")
                .MaximumLength(255).WithMessage("Tiêu đề không được vượt quá 255 ký tự");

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

            RuleFor(x => x.Thumbnail)
                .Must(thumbnail => thumbnail != null && thumbnail.Length > 0)
                .WithMessage("Ảnh đại diện không được để trống");

            RuleFor(x => x.Images)
                .Must(images => images == null || images.Count <= 10)
                .WithMessage("Chỉ được phép tối đa 10 hình ảnh")
                .When(x => x.Images != null);

            RuleFor(x => x.Videos)
                .Must(videos => videos == null || videos.Count <= 5)
                .WithMessage("Chỉ được phép tối đa 5 video")
                .When(x => x.Videos != null);
        }
    }

    public class IngredientDtoValidator : AbstractValidator<IngredientDto>
    {
        public IngredientDtoValidator()
        {
            RuleFor(x => x.Name)
                .NotEmpty().WithMessage("Tên nguyên liệu không được để trống")
                .MaximumLength(255).WithMessage("Tên nguyên liệu không được vượt quá 255 ký tự");

            RuleFor(x => x.Quantity)
                .MaximumLength(100).WithMessage("Số lượng không được vượt quá 100 ký tự")
                .When(x => !string.IsNullOrEmpty(x.Quantity));

            RuleFor(x => x.Unit)
                .MaximumLength(50).WithMessage("Đơn vị tính không được vượt quá 50 ký tự")
                .When(x => !string.IsNullOrEmpty(x.Unit));
        }
    }

    public class StepDtoValidator : AbstractValidator<StepDto>
    {
        public StepDtoValidator()
        {
            RuleFor(x => x.Title)
                .NotEmpty().WithMessage("Tiêu đề bước không được để trống")
                .MaximumLength(255).WithMessage("Tiêu đề bước không được vượt quá 255 ký tự");

            RuleFor(x => x.Description)
                .MaximumLength(5000).WithMessage("Mô tả bước không được vượt quá 5000 ký tự")
                .When(x => !string.IsNullOrWhiteSpace(x.Description));

            RuleFor(x => x.EstimatedTime)
                .GreaterThan(0).WithMessage("Thời gian ước tính phải lớn hơn 0")
                .When(x => x.EstimatedTime.HasValue);

            RuleFor(x => x.StepImages)
                .Must(images => images == null || images.Count <= 5)
                .WithMessage("Mỗi bước chỉ được phép tối đa 5 hình ảnh")
                .When(x => x.StepImages != null);
        }
    }
}
