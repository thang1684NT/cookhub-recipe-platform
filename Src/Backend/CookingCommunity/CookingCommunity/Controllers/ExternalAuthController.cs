using AspNet.Security.OAuth.GitHub;
using CookingCommunity.Exceptions;
using CookingCommunity.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.Facebook;

[Route("api/external-auth")]
[ApiController]
public class ExternalAuthController : ControllerBase
{
    private readonly IExternalAuthService _svc;
    private readonly ILogger<ExternalAuthController> _log;
    private readonly IAuthenticationService _authService;

    public ExternalAuthController(
        IExternalAuthService svc,
        ILogger<ExternalAuthController> log,
        IAuthenticationService authService) // THÊM DÒNG NÀY
    {
        _svc = svc;
        _log = log;
        _authService = authService;
    }

    // === 1. BẮT ĐẦU LOGIN ===
    [HttpGet("{provider}-login")]
    public IActionResult Start([FromRoute] string provider)
    {
        var scheme = provider.ToUpper() switch
        {
            "GOOGLE" => GoogleDefaults.AuthenticationScheme,
            "GITHUB" => GitHubAuthenticationDefaults.AuthenticationScheme,
            "FACEBOOK" => FacebookDefaults.AuthenticationScheme,
            _ => throw new NotSupportedException($"Provider {provider} not supported")
        };

        var redirectUri = Url.Action(nameof(Callback), "ExternalAuth", null, Request.Scheme);

        var properties = new AuthenticationProperties
        {
            RedirectUri = redirectUri,
            Items = { { "provider", provider.ToLower() } } // Lưu provider
        };

        return Challenge(properties, scheme);
    }

    // === 2. CALLBACK ===
    [HttpGet("callback")]
    public async Task<IActionResult> Callback()
    {
        try
        {
            var authenticateResult = await _authService.AuthenticateAsync(HttpContext, CookieAuthenticationDefaults.AuthenticationScheme);
            var provider = authenticateResult?.Properties?.Items["provider"];

            if (string.IsNullOrEmpty(provider))
            {
                _log.LogError("Provider not found in authentication properties");
                // ✅ Redirect về login với error
                return Redirect($"http://localhost:5173/login?error=provider_missing");
            }

            var scheme = provider switch
            {
                "google" => GoogleDefaults.AuthenticationScheme,
                "github" => GitHubAuthenticationDefaults.AuthenticationScheme,
                "facebook" => FacebookDefaults.AuthenticationScheme,
                _ => throw new NotSupportedException($"Provider {provider} not supported")
            };

            _log.LogInformation("Processing callback for {Provider}", provider);
            var result = await HttpContext.AuthenticateAsync(scheme);

            if (!result.Succeeded || result.Principal == null)
            {
                var error = result.Failure?.Message ?? "Unknown";
                _log.LogError("Auth failed: {Error}", error);
                // ✅ Redirect về login với error
                return Redirect($"http://localhost:5173/login?error=auth_failed&details={Uri.EscapeDataString(error)}");
            }

            var claims = result.Principal.Claims.ToList();
            var email = claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;
            var name = claims.FirstOrDefault(c => c.Type == ClaimTypes.Name)?.Value ?? "User";
            var uid = claims.FirstOrDefault(c => c.Type == ClaimTypes.NameIdentifier)?.Value;
            
            // Lấy ảnh đại diện từ Google (Google trả về claim type "picture")
            var picture = claims.FirstOrDefault(c => 
                c.Type == "picture" || 
                c.Type == "image" ||
                c.Type == "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/uri" ||
                c.Type.Contains("picture", StringComparison.OrdinalIgnoreCase)
            )?.Value;

            if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(uid))
            {
                // ✅ Redirect về login với error
                return Redirect($"http://localhost:5173/login?error=missing_claims");
            }

            var authResult = await _svc.HandleExternalLoginAsync(provider.ToUpper(), email, name, uid, picture, HttpContext);

            // ✅ Success - Trả về tokens
            var queryParams = $"accessToken={authResult.AccessToken}" +
                             $"&refreshToken={Uri.EscapeDataString(authResult.RefreshToken)}" +
                             $"&refreshTokenExpiry={Uri.EscapeDataString(authResult.RefreshTokenExpiry.ToString("o"))}" +
                             $"&provider={provider}";

            return Redirect($"http://localhost:5173/login?{queryParams}");
        }
        catch (AppException ex) // ✅ Bắt AppException riêng
        {
            _log.LogWarning(ex, "Business logic error: {Code} - {Message}", ex.ErrorCode.Status, ex.Message);

            // ✅ Redirect về login với error code và message
            var errorParams = $"error=app_error&errorCode={ex.ErrorCode.Status}&errorMessage={Uri.EscapeDataString(ex.Message)}";
            return Redirect($"http://localhost:5173/login?{errorParams}");
        }
        catch (Exception ex) // ✅ Bắt các exception khác
        {
            _log.LogError(ex, "Unexpected callback error");

            var errorParams = $"error=server_error&errorMessage={Uri.EscapeDataString(ex.Message)}";
            return Redirect($"http://localhost:5173/login?{errorParams}");
        }
    }
}