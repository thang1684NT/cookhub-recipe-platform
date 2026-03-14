using AutoMapper;
using CookingCommunity.DTO.Response;
using CookingCommunity.Models;
using System.Linq;

namespace CookingCommunity.Mapper
{
    public class MessageProfile : Profile
    {
        public MessageProfile()
        {
            CreateMap<Message, MessageResponse>()
                .ForMember(dest => dest.SenderUsername, opt => opt.MapFrom(src => src.Sender.Username))
                .ForMember(dest => dest.SenderAvatarUrl, opt => opt.MapFrom(src => src.Sender.AvatarUrl));

            CreateMap<Conversation, ConversationResponse>()
                .ForMember(dest => dest.ConversationId, opt => opt.MapFrom(src => src.Id))
                .ForMember(dest => dest.Participants, opt => opt.MapFrom(src => 
                    src.ConversationParticipants.Select(cp => new ParticipantDto
                    {
                        UserId = cp.UserId,
                        Username = cp.User.Username,
                        AvatarUrl = cp.User.AvatarUrl
                    }).ToList()))
                .ForMember(dest => dest.Messages, opt => opt.MapFrom(src => src.Messages));
        }
    }
}
