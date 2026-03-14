    using static Google.Apis.Requests.RequestError;

namespace CookingCommunity.Exceptions
{
    public class AppException : Exception
    {
        public ErrorCode ErrorCode { get; }

        public AppException(ErrorCode errorCode)
            : base(errorCode.Message)
        {
            ErrorCode = errorCode;
        }

        public AppException(ErrorCode errorCode, string message)
            : base(message)
        {
            ErrorCode = errorCode;
        }
    }
}
