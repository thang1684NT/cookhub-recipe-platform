using AutoMapper;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;

namespace CookingCommunity.Mapper
{
    public class UserActivityProfile : Profile
    {
        public UserActivityProfile()
        {
            CreateMap<UserActivity, UserActivityResponseDto>()
                    .ForMember(dest => dest.RecipeId, opt => opt.Ignore())
                .ForMember(dest => dest.CreatedAt,
                    opt => opt.MapFrom(src => src.CreatedAt ?? DateTime.Now));

            CreateMap<CreateUserActivityRequestDto, UserActivity>()
                .ForMember(dest => dest.Id, opt => opt.Ignore())
                .ForMember(dest => dest.CreatedAt, opt => opt.MapFrom(src => DateTime.Now))
                .ForMember(dest => dest.User, opt => opt.Ignore())
                .ForMember(dest => dest.Description, opt => opt.MapFrom(src => src.Description)); // ✅ Thêm dòng này
        }
    }
}
