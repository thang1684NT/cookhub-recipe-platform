using System.Text.Json.Serialization;

namespace CookingCommunity.DTO.Response
{
    public class ApiResponse<T>
    {
        public int Status { get; set; }
        public string Message { get; set; } = string.Empty;

        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
        public T? Data { get; set; }

        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
        public Dictionary<string, List<string>>? Errors { get; set; }

        public static ApiResponse<T> Success(T? data, string message = "Success", int status = 200)
            => new() { Status = status, Message = message, Data = data };

        public static ApiResponse<T> Fail(string message, int status = 400)
            => new() { Status = status, Message = message };

        public static ApiResponse<T> Fail(string message, Dictionary<string, List<string>> errors, int status = 422)
            => new() { Status = status, Message = message, Errors = errors };
    }
}
