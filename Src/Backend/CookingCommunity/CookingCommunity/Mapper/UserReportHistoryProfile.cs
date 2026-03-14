using AutoMapper;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;

namespace CookingCommunity.Mapper
{
    public class UserReportHistoryProfile : Profile
    {
        public UserReportHistoryProfile()
        {
            CreateMap<Report, UserReportHistoryDto>()
                .ForMember(dest => dest.TargetTitle, opt => opt.Ignore())
                .ForMember(dest => dest.TargetUsername, opt => opt.Ignore())
                .ForMember(dest => dest.RecipeId, opt => opt.Ignore())
                .ForMember(dest => dest.HandledByUsername, opt => opt.Ignore());
        }
    }
}
