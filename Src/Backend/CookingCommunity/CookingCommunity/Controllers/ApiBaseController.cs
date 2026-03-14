using CookingCommunity.DTO.Response;
using CookingCommunity.Exceptions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace CookingCommunity.Controllers
{
    public delegate Task<IActionResult> SafeActionDelegate();
    [ApiController]
    public class ApiBaseController<T> : ControllerBase
    {
        protected readonly ILogger<T> _logger;

        protected ApiBaseController(ILogger<T> logger)
        {
            _logger = logger;
        }

        protected async Task<IActionResult> SafeAction<TResponse>(Func<Task<ApiResponse<TResponse>>> action)
        {
            // ✅ KIỂM TRA VALIDATION TRƯỚC
            if (!ModelState.IsValid)
            {
                var errors = GetValidationErrors();
                _logger.LogWarning("Validation failed: {Errors}", errors);
                var response = ApiResponse<TResponse>.Fail("Validation failed", errors, 422);
                return UnprocessableEntity(response);
            }

            try
            {
                var response = await action();
                return StatusCode(response.Status, response);
            }
            catch (AppException ex)
            {
                _logger.LogWarning(ex, "AppException: {Code} - {Message}", ex.ErrorCode.Status, ex.ErrorCode.Message);
                var response = ApiResponse<TResponse>.Fail(ex.ErrorCode.Message, (int)ex.ErrorCode.HttpCode);
                return StatusCode((int)ex.ErrorCode.HttpCode, response);
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "ArgumentException: {Message}", ex.Message);
                return BadRequest(ApiResponse<TResponse>.Fail(ex.Message, 400));
            }
            catch (KeyNotFoundException ex)
            {
                _logger.LogWarning(ex, "KeyNotFoundException: {Message}", ex.Message);
                return NotFound(ApiResponse<TResponse>.Fail(ex.Message, 404));
            }
            catch (Microsoft.EntityFrameworkCore.DbUpdateException ex)
            {
                _logger.LogError(ex, "Database update exception in {Action}", typeof(T).Name);
                
                // ✅ Xử lý Foreign Key constraint violation
                var innerException = ex.InnerException?.Message ?? ex.Message;
                if (innerException.Contains("FOREIGN KEY") || innerException.Contains("FK_"))
                {
                    return BadRequest(ApiResponse<TResponse>.Fail(
                        "Invalid reference: One or more related records do not exist. Please check your data and try again.", 
                        400));
                }
                
                // ✅ Xử lý các lỗi database khác
                return BadRequest(ApiResponse<TResponse>.Fail(
                    "Database error: " + innerException, 
                    400));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unhandled exception in {Action}: {Message}\n{StackTrace}", 
                    typeof(T).Name, ex.Message, ex.StackTrace);
                return StatusCode(500, ApiResponse<TResponse>.Fail("Internal server error", 500));
            }
        }

        private Dictionary<string, List<string>> GetValidationErrors()
        {
            var errors = new Dictionary<string, List<string>>();

            foreach (var (key, value) in ModelState)
            {
                if (value.ValidationState == ModelValidationState.Invalid)
                {
                    var fieldErrors = value.Errors
                        .Select(e => e.ErrorMessage)
                        .Where(msg => !string.IsNullOrWhiteSpace(msg))
                        .ToList();

                    if (fieldErrors.Any())
                    {

                        var fieldName = key.Contains('.') ? key.Split('.').Last() : key;
                        errors[fieldName] = fieldErrors;
                    }
                }
            }

            return errors;
        }

    }
}
