using AspNet.Security.OAuth.GitHub;
using CookingCommunity.Data;
using CookingCommunity.Interfaces;
using CookingCommunity.Mapper;
using CookingCommunity.Models;
using CookingCommunity.Repositories;
using CookingCommunity.Services;
using CookingCommunity.Validator;
using FluentValidation;
using FluentValidation.AspNetCore;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Text;

    var builder = WebApplication.CreateBuilder(args);

// === 1. Logging ===
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();

// === 2. Swagger ===
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() { Title = "CookingCommunity API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new Microsoft.OpenApi.Models.OpenApiSecurityScheme
    {
        In = Microsoft.OpenApi.Models.ParameterLocation.Header,
        Description = "Nhập JWT token: Bearer {token}",
        Name = "Authorization",
        Type = Microsoft.OpenApi.Models.SecuritySchemeType.Http,
        Scheme = "bearer"
    });
    c.AddSecurityRequirement(new Microsoft.OpenApi.Models.OpenApiSecurityRequirement
    {
        {
            new Microsoft.OpenApi.Models.OpenApiSecurityScheme
            {
                Reference = new Microsoft.OpenApi.Models.OpenApiReference
                {
                    Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

// === 3. Database ===
builder.Services.AddDbContext<CookingCommunityContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddSingleton(provider =>
{
    var config = provider.GetRequiredService<IConfiguration>();
    var url = config["Supabase:Url"];
    var key = config["Supabase:Key"];

    return new Supabase.Client(url, key, new Supabase.SupabaseOptions
    {
        AutoConnectRealtime = false
    });
});
// === 4. AutoMapper - Đăng ký tất cả profiles một lần ===
builder.Services.AddAutoMapper(typeof(AuthProfile), typeof(AdminUserProfile),
    typeof(AdminRecipeProfile), typeof(NotificationProfile), typeof(CommentMapper), typeof(RatingProfile),
    typeof(UserActivityProfile), typeof(MessageProfile), typeof(UserReportHistoryProfile));

// === 5. Repositories ===
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IRecipeRepository, RecipeRepository>();
builder.Services.AddScoped<ICategoryRepository, CategoryRepository>();
builder.Services.AddScoped<ICountryRepository, CountryRepository>();
builder.Services.AddScoped<IFavoriteRepository, FavoriteRepository>();
builder.Services.AddScoped<IFollowRepository, FollowRepository>();
builder.Services.AddScoped<INotificationRepository, NotificationRepository>();
builder.Services.AddScoped<IAdminUserRepository, AdminUserRepository>();
builder.Services.AddScoped<ICommentRepository,CommentRepository >();
builder.Services.AddScoped<IRatingRepository, RatingRepository>();
builder.Services.AddScoped<IUserActivityRepository, UserActivityRepository>();
builder.Services.AddScoped<IMessageRepository, MessageRepository>();
builder.Services.AddScoped<IConversationRepository, ConversationRepository>();
builder.Services.AddScoped<IUserReportHistoryRepository, UserReportHistoryRepository>();
builder.Services.AddScoped<IUserReportHistoryService, UserReportHistoryService>();
// === 6. Services ===
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IExternalAuthService, ExternalAuthService>();
builder.Services.AddScoped<IRecipeService, RecipeService>();
builder.Services.AddScoped<IRecipeFileService, RecipeFileService>();
builder.Services.AddScoped<IRecipeMappingService, RecipeMappingService>();
builder.Services.AddScoped<IRecipeValidationService, RecipeValidationService>();
builder.Services.AddScoped<IRecipeFormService, RecipeFormService>();
builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddScoped<IAdminUserService, AdminUserService>();
builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddScoped<IAdminRecipeService, AdminRecipeService>();
builder.Services.AddScoped<IFollowService, FollowService>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<INotificationEventService, NotificationEventService>();
builder.Services.AddScoped<IModeratorService, ModeratorService>();
builder.Services.AddScoped<ICommentService, CommentService>();
builder.Services.AddScoped<IFavoriteService, FavoriteService>();
builder.Services.AddScoped<IRatingService, RatingService>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<IReportRepository, ReportRepository>();
builder.Services.AddScoped<IUserReportService, UserReportService>();
builder.Services.AddScoped<IAdminStatsRepository, AdminStatsRepository>();
builder.Services.AddScoped<IAdminStatsService, AdminStatsService>();
builder.Services.AddScoped<ReportRepository>();
builder.Services.AddScoped<IUserActivityService, UserActivityService>();
builder.Services.AddScoped<IActivityLoggerService, ActivityLoggerService>();
builder.Services.AddScoped<IMessageService, MessageService>();
builder.Services.AddScoped<IConversationService, ConversationService>();
builder.Services.AddSignalR();
builder.Services.AddScoped<IGeminiService, GeminiService>();
builder.Services.AddHttpClient<IGeminiService, GeminiService>();
builder.Services.AddScoped<IGroqService, GroqService>();
builder.Services.AddHttpClient<IGroqService, GroqService>();

builder.Services.AddScoped<IVectorSearchService, VectorSearchService>();

// === 7. FluentValidation ===
builder.Services.AddControllers();
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddFluentValidationClientsideAdapters();
builder.Services.AddValidatorsFromAssemblyContaining<RegisterRequestValidator>();
builder.Services.AddValidatorsFromAssemblyContaining<CreateCommentRequestValidator>();

// === 8. CORS (Updated for SignalR) ===
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.WithOrigins("http://localhost:3000", "http://localhost:5173", "http://localhost:5174", "http://localhost:7060")
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials(); // Required for SignalR
    });
});

// === 9. AUTHENTICATION ===
builder.Services.AddAuthentication(options =>
{
    // JWT là scheme chính
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    // Cookie để SignIn từ external providers
    options.DefaultSignInScheme = CookieAuthenticationDefaults.AuthenticationScheme;
})
// JWT Bearer
.AddJwtBearer(JwtBearerDefaults.AuthenticationScheme, options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        ValidAudience = builder.Configuration["Jwt:Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!))
    };
})
// ✅ Google OAuth - SIMPLE CONFIG
.AddGoogle(GoogleDefaults.AuthenticationScheme, options =>
{
    options.ClientId = builder.Configuration["ExternalAuth:Google:ClientId"]!;
    options.ClientSecret = builder.Configuration["ExternalAuth:Google:ClientSecret"]!;
    options.SaveTokens = true;
    
    // Thêm scope để lấy profile và email (bao gồm ảnh đại diện)
    options.Scope.Add("profile");
    options.Scope.Add("email");
    
    // Map claim "picture" từ Google
    options.ClaimActions.MapJsonKey("picture", "picture", "url");
})
// GitHub – dùng mặc định /signin-github
.AddGitHub(GitHubAuthenticationDefaults.AuthenticationScheme, options =>
{
    options.ClientId = builder.Configuration["ExternalAuth:GitHub:ClientId"]!;
    options.ClientSecret = builder.Configuration["ExternalAuth:GitHub:ClientSecret"]!;
    options.Scope.Add("user:email");
    options.SaveTokens = true;
})
.AddFacebook(options =>
{
    options.AppId = builder.Configuration["ExternalAuth:Facebook:AppId"]!;
    options.AppSecret = builder.Configuration["ExternalAuth:Facebook:AppSecret"]!;

    options.CallbackPath = "/signin-facebook";
    options.SaveTokens = true;

    // Yêu cầu các quyền
    options.Scope.Add("email");
    options.Scope.Add("public_profile");

    // Lấy các field cụ thể
    options.Fields.Add("name");
    options.Fields.Add("email");
    options.Fields.Add("picture");
})
.AddCookie(CookieAuthenticationDefaults.AuthenticationScheme);

// === 10. API Behavior - Tắt validation mặc định ===
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.SuppressModelStateInvalidFilter = true;
});



// === 11. AUTHORIZATION POLICIES ===
builder.Services.AddAuthorization(options =>
{
    // Policy 1: RequireAdminRole
    options.AddPolicy("RequireAdminRole", policy =>
        policy.RequireAssertion(context =>
        {
            var roleClaim = context.User.FindFirst(ClaimTypes.Role);
            if (roleClaim == null) return false;

            if (roleClaim.Value.Equals("ADMIN", StringComparison.OrdinalIgnoreCase))
                return true;

            if (int.TryParse(roleClaim.Value, out int roleId))
                return roleId == 3; 

            return false;
        }));

    // Policy 2: AdminOrModerator
    options.AddPolicy("AdminOrModerator", policy =>
        policy.RequireAssertion(context =>
            context.User.HasClaim(c => c.Type == ClaimTypes.Role &&
                (c.Value == "3" || c.Value == "2"))));
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<CookingCommunityContext>();
    var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
    await DbInitializer.InitializeAsync(context, config);
}

// === Swagger (Development only) ===
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// === Static Files ===
app.UseStaticFiles(); // Serve từ wwwroot

// === Uploads - Tất cả file upload vào 1 thư mục duy nhất ===
var uploadsPath = Path.Combine(app.Environment.ContentRootPath, "uploads");
var imagesPath = Path.Combine(uploadsPath, "images");
var videosPath = Path.Combine(uploadsPath, "videos");

// Tạo cấu trúc thư mục
Directory.CreateDirectory(imagesPath);
Directory.CreateDirectory(videosPath);

// Serve toàn bộ thư mục uploads qua /uploads
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadsPath),
    RequestPath = "/uploads"
});

// === Middleware Pipeline ===
app.UseCors("AllowAll");
//app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
// === SignalR Hub ===
app.MapHub<CookingCommunity.Hubs.ChatHub>("/chathub");

app.Run();