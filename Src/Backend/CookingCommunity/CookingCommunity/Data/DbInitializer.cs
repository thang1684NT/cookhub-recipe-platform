using CookingCommunity.Enums;
using CookingCommunity.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using System.Linq;

namespace CookingCommunity.Data
{
    public static class DbInitializer
    {
        public static async Task InitializeAsync(CookingCommunityContext context, IConfiguration config)
        {
            await context.Database.MigrateAsync();
            await EnsureNotificationTypeConstraintAsync(context);

            // Kiểm tra có admin chưa
            if (await context.Users.AnyAsync(u => u.Role.Name == "ADMIN"))
                return;

            // Tạo role ADMIN nếu chưa có
            var adminRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "ADMIN");
            if (adminRole == null)
            {
                adminRole = new Role { Name = "ADMIN", Description = "Quản trị viên hệ thống" };
                context.Roles.Add(adminRole);
                await context.SaveChangesAsync();
            }

            // Tạo admin account từ appsettings.json
            var adminConfig = config.GetSection("AdminAccount");
            var username = adminConfig["Username"];
            var email = adminConfig["Email"];
            var password = adminConfig["Password"];

            var adminUser = new User
            {
                Username = username,
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
                FullName = "Administrator",
                RoleId = adminRole.Id,
                Status = "ACTIVE",
                Level = "TRUSTED",
                TrustScore = 1000,
                CreatedAt = DateTime.Now
            };

            context.Users.Add(adminUser);
            await context.SaveChangesAsync();

            Console.WriteLine("Admin account created: {username}/{password}");
        }

        private static async Task EnsureNotificationTypeConstraintAsync(CookingCommunityContext context)
        {
            try
            {
                var allowedTypes = NotificationTypes.UserNotificationTypes
                    .Concat(NotificationTypes.ModeratorNotificationTypes)
                    .Append("APPROVAL")
                    .Distinct()
                    .ToArray();

                var allowedValuesSql = string.Join(", ", allowedTypes.Select(type => $"'{type}'"));

                const string dropConstraintSql = @"
DECLARE @constraintName NVARCHAR(128);
DECLARE @sql NVARCHAR(MAX);

SELECT @constraintName = cc.name
FROM sys.check_constraints AS cc
INNER JOIN sys.tables AS t ON cc.parent_object_id = t.object_id
INNER JOIN sys.columns AS c ON c.object_id = t.object_id AND c.column_id = cc.parent_column_id
WHERE t.name = 'notifications' AND c.name = 'type';

IF @constraintName IS NOT NULL
BEGIN
    SET @sql = 'ALTER TABLE dbo.notifications DROP CONSTRAINT ' + QUOTENAME(@constraintName) + ';';
    EXEC sp_executesql @sql;
END";

                var addConstraintSql = $@"
ALTER TABLE dbo.notifications WITH CHECK
ADD CONSTRAINT CK_notifications_type CHECK ([type] IN ({allowedValuesSql}));";

                await context.Database.ExecuteSqlRawAsync(dropConstraintSql);
                await context.Database.ExecuteSqlRawAsync(addConstraintSql);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Failed to sync notification type constraint: {ex.Message}");
            }
        }
    }
}
