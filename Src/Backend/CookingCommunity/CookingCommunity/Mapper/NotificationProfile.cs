using AutoMapper;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;

namespace CookingCommunity.Mapper
{
    public class NotificationProfile : Profile
    {
        public NotificationProfile()
        {
            CreateMap<Notification, NotificationDto>()
                .ForMember(dest => dest.Link, opt => opt.MapFrom(src => ExtractLink(src.Message)))
                .ForMember(dest => dest.Message, opt => opt.MapFrom(src => ExtractMessage(src.Message)));
        }

        private static string? ExtractLink(string message)
        {
            if (string.IsNullOrEmpty(message)) return null;
            var parts = message.Split('|');
            if (parts.Length > 1 && parts[1].StartsWith("link:"))
            {
                return parts[1].Substring("link:".Length);
            }
            return null;
        }

        private static string ExtractMessage(string message)
        {
            if (string.IsNullOrEmpty(message)) return "";
            var parts = message.Split('|');
            return parts[0];
        }
    }
}
