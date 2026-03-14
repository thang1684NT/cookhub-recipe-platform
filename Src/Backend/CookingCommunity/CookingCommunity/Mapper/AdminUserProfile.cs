using AutoMapper;
using CookingCommunity.DTO.Request;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;

namespace CookingCommunity.Mapper
{
    public class AdminUserProfile : Profile
    {

        public AdminUserProfile() {

            CreateMap<User, UserAdminResponse>()
            .ForMember(dest => dest.RoleName, opt => opt.MapFrom(src => src.Role.Name))
            .ForMember(dest => dest.TrustScore, opt => opt.MapFrom(src => src.TrustScore ?? 0));

            CreateMap<UpdateUserAdminRequest, User>()
                .ForAllMembers(opt => opt.Condition((src, dest, srcMember) => srcMember != null));

        }

    }
}
