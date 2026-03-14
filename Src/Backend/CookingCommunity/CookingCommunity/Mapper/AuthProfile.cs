using AutoMapper;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;

namespace CookingCommunity.Mapper
{
    public class AuthProfile : Profile
    {
        public AuthProfile()
        {
            // 🔹 Cấu hình chuyển đổi giữa DateTime và DateOnly
            CreateMap<DateTime, DateOnly>().ConvertUsing(src => DateOnly.FromDateTime(src));
            CreateMap<DateOnly, DateTime>().ConvertUsing(src => src.ToDateTime(TimeOnly.MinValue));

            // 🔹 Register mapping
            CreateMap<RegisterRequestDto, User>()
                .ForMember(dest => dest.PasswordHash, opt => opt.Ignore()) // Handle hashing separately
                .ForMember(dest => dest.RoleId, opt => opt.MapFrom(src => 1)) // Default role id=1
                .ForMember(dest => dest.Level, opt => opt.Ignore())
                .ForMember(dest => dest.TrustScore, opt => opt.Ignore())
                .ForMember(dest => dest.Status, opt => opt.Ignore())
                .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
                .ForMember(dest => dest.LoginProvider, opt => opt.Ignore())
                .ForMember(dest => dest.LastLogin, opt => opt.Ignore());

            // 🔹 Map từ User sang DTO (với RoleName)
            CreateMap<User, UserDto>()
                .ForMember(dest => dest.RoleName, opt => opt.MapFrom(src => src.Role != null ? src.Role.Name : null));

            // 🔹 Map sang AuthResponse
            CreateMap<User, AuthResponseDto>()
                .ForMember(dest => dest.User, opt => opt.MapFrom(src => src));

            CreateMap<User, ExternalAuthResponseDto>()
                .ForMember(dest => dest.Provider, opt => opt.MapFrom(src => src.LoginProvider))
                .ForMember(dest => dest.User, opt => opt.MapFrom(src => src));

            // Map User to UserProfileDto (inherits from UserDto)
            CreateMap<User, UserProfileDto>()
                .IncludeBase<User, UserDto>();

            // Map UserActivityLog to UserActivityLogDto
            CreateMap<UserActivityLog, UserActivityLogDto>();

        }
    }
}
