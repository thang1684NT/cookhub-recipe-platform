using System.Net;

namespace CookingCommunity.Exceptions
{
    public class ErrorCode
    {
        public int Status { get; }
        public string Message { get; }
        public HttpStatusCode HttpCode { get; }

        private ErrorCode(int status, string message, HttpStatusCode httpCode)
        {
            Status = status;
            Message = message;
            HttpCode = httpCode;
        }

        // ✅ Chung
        public static readonly ErrorCode SUCCESS = new(200, "Thành công", HttpStatusCode.OK);
        public static readonly ErrorCode VALIDATION_ERROR = new(422, "Xác thực thất bại", HttpStatusCode.UnprocessableEntity);
        public static readonly ErrorCode INTERNAL_SERVER_ERROR = new(500, "Lỗi máy chủ nội bộ", HttpStatusCode.InternalServerError);

        // Lỗi liên quan đến người dùng
        public static readonly ErrorCode USER_EXISTED = new(1001, "Người dùng đã tồn tại", HttpStatusCode.BadRequest);
        public static readonly ErrorCode Email_EXISTED = new(1014, "Email đã tồn tại", HttpStatusCode.BadRequest);
        public static readonly ErrorCode USER_NOT_FOUND = new(1002, "Không tìm thấy người dùng", HttpStatusCode.NotFound);
        public static readonly ErrorCode USER_INVALID_CREDENTIALS = new(1003, "Tên đăng nhập hoặc mật khẩu không hợp lệ", HttpStatusCode.BadRequest);
        public static readonly ErrorCode USER_EMAIL_NOT_VERIFIED = new(1004, "Email chưa được xác minh", HttpStatusCode.BadRequest);
        public static readonly ErrorCode OTP_INVALID = new(1005, "Mã OTP không hợp lệ hoặc đã hết hạn", HttpStatusCode.BadRequest);
        public static readonly ErrorCode OTP_ALREADY_USED = new(1006, "Mã OTP đã được sử dụng", HttpStatusCode.BadRequest);
        public static readonly ErrorCode EMAIL_SEND_FAILED = new(1007, "Gửi email thất bại", HttpStatusCode.InternalServerError);
        public static readonly ErrorCode PASSWORD_MISMATCH = new(1008, "Mật khẩu không khớp", HttpStatusCode.BadRequest);
        public static readonly ErrorCode INVALID_FULL_NAME = new(1009, "Họ và tên chứa ký tự không hợp lệ", HttpStatusCode.BadRequest);
        public static readonly ErrorCode INVALID_PASSWORD_FORMAT = new(1010, "Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt", HttpStatusCode.BadRequest);
        public static readonly ErrorCode REFRESH_TOKEN_INVALID = new(1011, "Refresh token không hợp lệ", HttpStatusCode.Unauthorized);
        public static readonly ErrorCode REFRESH_TOKEN_EXPIRED = new(1012, "Refresh token đã hết hạn", HttpStatusCode.Unauthorized);
        public static readonly ErrorCode USER_ALREADY_VERIFIED = new(1013, "Người dùng đã được xác minh", HttpStatusCode.BadRequest);
        public static readonly ErrorCode USER_SOCIAL_LOGIN = new(1015, "Tài khoản của bạn đang đăng nhập bằng mạng xã hội, không thể đặt lại mật khẩu qua email", HttpStatusCode.BadRequest);
        public static readonly ErrorCode USER_BANNED = new(1016, "Tài khoản của bạn đã bị khóa", HttpStatusCode.Forbidden);
        public static readonly ErrorCode Email_NOT_FOUND = new(1017, "Email không tồn tại trong hệ thống", HttpStatusCode.NotFound);

        // Công thức
        public static readonly ErrorCode RECIPE_NOT_FOUND = new(2001, "Không tìm thấy công thức", HttpStatusCode.NotFound);
        public static readonly ErrorCode FORBIDDEN = new(2002, "Bị cấm", HttpStatusCode.Forbidden);
        public static readonly ErrorCode BAD_REQUEST = new(2003, "Yêu cầu không hợp lệ", HttpStatusCode.BadRequest);

        // Quản trị viên
        public static readonly ErrorCode ADMIN_USER_NOT_FOUND = new(2001, "Không tìm thấy người dùng", HttpStatusCode.NotFound);
        public static readonly ErrorCode ADMIN_ROLE_NOT_FOUND = new(2002, "Không tìm thấy vai trò", HttpStatusCode.NotFound);
        public static readonly ErrorCode ADMIN_INVALID_ROLE = new(2003, "Tên vai trò không hợp lệ", HttpStatusCode.BadRequest);
        public static readonly ErrorCode ADMIN_INVALID_STATUS = new(2004, "Trạng thái không hợp lệ", HttpStatusCode.BadRequest);
        public static readonly ErrorCode ADMIN_UPDATE_FAILED = new(2005, "Cập nhật người dùng thất bại", HttpStatusCode.InternalServerError);
        public static readonly ErrorCode ADMIN_BAN_FAILED = new(2006, "Khóa người dùng thất bại", HttpStatusCode.InternalServerError);
        public static readonly ErrorCode ADMIN_CANNOT_BAN_ADMIN = new(2007, "Không thể khóa quản trị viên khác", HttpStatusCode.Forbidden);
        public static readonly ErrorCode ADMIN_CANNOT_MODIFY = new(2008, "Không thể chỉnh sửa tài khoản quản trị viên", HttpStatusCode.Forbidden);
        public static readonly ErrorCode ADMIN_ALREADY_EXISTS = new(2009, "Tài khoản quản trị viên đã tồn tại", HttpStatusCode.Forbidden);
        public static readonly ErrorCode ADMIN_CANNOT_DELETE = new(2010, "Không thể xóa tài khoản quản trị viên", HttpStatusCode.Forbidden);
        public static readonly ErrorCode ADMIN_USER_NOT_BANNED = new(2011, "Người dùng chưa bị khóa", HttpStatusCode.BadRequest);
        public static readonly ErrorCode ADMIN_CANNOT_DELETE_ADMIN = new(2012, "Không thể xóa vĩnh viễn quản trị viên", HttpStatusCode.Forbidden);

        // Báo cáo
        public static readonly ErrorCode RECIPE_BEEN_Processed = new(3002, "Báo cáo đã được xử lý", HttpStatusCode.AlreadyReported);

        // Bình luận
        public static readonly ErrorCode COMMENT_NOT_FOUND = new(4001, "Không tìm thấy bình luận", HttpStatusCode.NotFound);
        public static readonly ErrorCode COMMENT_FORBIDDEN_DELETE = new(4002, "Bạn không có quyền xóa bình luận này", HttpStatusCode.Forbidden);
        public static readonly ErrorCode COMMENT_INVALID_PARENT = new(4003, "Bình luận cha không hợp lệ", HttpStatusCode.BadRequest);
        public static readonly ErrorCode COMMENT_CONTENT_REQUIRED = new(4004, "Nội dung bình luận là bắt buộc", HttpStatusCode.BadRequest);

        // Đánh giá
        public static readonly ErrorCode YOU_NOT_RATING = new(5001, "Bạn chưa đánh giá công thức này", HttpStatusCode.BadRequest);
        public static readonly ErrorCode YOU_ALREADY_RATED = new(5002, "Bạn đã đánh giá công thức này rồi", HttpStatusCode.BadRequest);

        // Nhắn tin
        public static readonly ErrorCode CONVERSATION_NOT_FOUND = new(6001, "Không tìm thấy cuộc hội thoại", HttpStatusCode.NotFound);
        public static readonly ErrorCode CANNOT_MESSAGE_YOURSELF = new(6002, "Không thể gửi tin nhắn cho chính mình", HttpStatusCode.BadRequest);
        public static readonly ErrorCode UNAUTHORIZED_ACCESS = new(6003, "Truy cập trái phép vào cuộc hội thoại", HttpStatusCode.Forbidden);

        // Khác
        public static readonly ErrorCode NOT_FOUND = new(6969, "Báo cáo không tồn tại", HttpStatusCode.BadRequest);
        public static readonly ErrorCode UNAUTHORIZED = new(180426, "Không có quyền truy cập", HttpStatusCode.Unauthorized);

        // Lỗi dịch vụ AI
        public static readonly ErrorCode AI_SERVICE_ERROR = new(7001, "Lỗi dịch vụ AI", HttpStatusCode.InternalServerError);
        public static readonly ErrorCode AI_CONNECTION_FAILED = new(7002, "Kết nối đến dịch vụ AI thất bại", HttpStatusCode.ServiceUnavailable);
        public static readonly ErrorCode AI_RESPONSE_PARSE_ERROR = new(7003, "Phân tích phản hồi AI thất bại", HttpStatusCode.InternalServerError);

        public override string ToString() => $"{Status}: {Message}";
    }
}