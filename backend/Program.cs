using System.IdentityModel.Tokens.Jwt;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using CottonIndustry.Data;
using CottonIndustry.Models;
using CottonIndustry.Services;

// Check administrator setup command

var seedAdmin = args.Contains("--seed-admin");

var builder = WebApplication.CreateBuilder(
    args.Where(arg => arg != "--seed-admin")
        .ToArray()
);

// Add controllers

builder.Services.AddControllers();

builder.Services.AddProblemDetails(options =>
{
    options.CustomizeProblemDetails = context =>
    {
        if (context.ProblemDetails.Status == 500)
        {
            context.ProblemDetails.Title =
                "An unexpected server error occurred.";

            context.ProblemDetails.Detail = null;
        }
    };
});

builder.Services.AddEndpointsApiExplorer();

// PostgreSQL database configuration

var connectionString = builder.Configuration
    .GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException(
        "Database connection string is missing."
    );

builder.Services.AddDbContext<ApplicationDbContext>(
    options => options.UseNpgsql(connectionString)
);

// Password hashing configuration

builder.Services.Configure<PasswordHasherOptions>(
    options =>
    {
        options.CompatibilityMode =
            PasswordHasherCompatibilityMode.IdentityV3;

        options.IterationCount = 210000;
    }
);

builder.Services.AddScoped<
    IPasswordHasher<AppUser>,
    PasswordHasher<AppUser>
>();

builder.Services.AddScoped<JwtTokenService>();

// JWT configuration

var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException(
        "JWT key is missing. Complete Step 214."
    );

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException(
        "JWT issuer is missing."
    );

var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException(
        "JWT audience is missing."
    );

var keyBytes = Convert.FromBase64String(jwtKey);

if (keyBytes.Length < 32)
{
    throw new InvalidOperationException(
        "JWT signing key must contain at least 32 bytes."
    );
}

// Authentication

builder.Services
    .AddAuthentication(
        JwtBearerDefaults.AuthenticationScheme
    )
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;

        options.TokenValidationParameters =
            new TokenValidationParameters
            {
                ValidateIssuer = true,

                ValidateAudience = true,

                ValidateLifetime = true,

                ValidateIssuerSigningKey = true,

                RequireExpirationTime = true,

                RequireSignedTokens = true,

                ValidIssuer = jwtIssuer,

                ValidAudience = jwtAudience,

                IssuerSigningKey =
                    new SymmetricSecurityKey(keyBytes),

                ValidAlgorithms = new[]
                {
                    SecurityAlgorithms.HmacSha256
                },

                NameClaimType = "name",

                RoleClaimType = "role",

                ClockSkew = TimeSpan.FromSeconds(30)
            };

        // Check account status on authenticated requests

        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var userId = context.Principal?
                    .FindFirst(
                        JwtRegisteredClaimNames.Sub
                    )?.Value;

                var role = context.Principal?
                    .FindFirst("role")?.Value;

                if (
                    !int.TryParse(userId, out var id) ||
                    string.IsNullOrWhiteSpace(role)
                )
                {
                    context.Fail("Invalid user token.");

                    return;
                }

                var database = context.HttpContext
                    .RequestServices
                    .GetRequiredService<
                        ApplicationDbContext
                    >();

                var validUser = await database.Users
                    .AsNoTracking()
                    .AnyAsync(
                        u =>
                            u.Id == id &&
                            u.IsActive &&
                            u.Role == role,

                        context.HttpContext.RequestAborted
                    );

                if (!validUser)
                {
                    context.Fail(
                        "User account is no longer authorized."
                    );
                }
            }
        };
    });

// Require login for all backend controllers

builder.Services.AddAuthorization(options =>
{
    var adminPolicy =
        new AuthorizationPolicyBuilder()
            .RequireAuthenticatedUser()
            .RequireRole("Admin")
            .Build();

    options.DefaultPolicy = adminPolicy;

    options.FallbackPolicy = adminPolicy;
});

// Limit repeated login attempts

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode =
        StatusCodes.Status429TooManyRequests;

    options.AddPolicy("login", context =>
        RateLimitPartition.GetFixedWindowLimiter(

            partitionKey:
                context.Connection.RemoteIpAddress?
                    .ToString() ?? "unknown",

            factory: _ =>
                new FixedWindowRateLimiterOptions
                {
                    PermitLimit = 10,

                    Window = TimeSpan.FromMinutes(1),

                    QueueLimit = 0,

                    AutoReplenishment = true
                }
        )
    );
});

// Swagger configuration

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc(
        "v1",

        new OpenApiInfo
        {
            Title = "Cotton Industry Management API",

            Version = "v1"
        }
    );

    options.AddSecurityDefinition(
        "Bearer",

        new OpenApiSecurityScheme
        {
            Name = "Authorization",

            Type = SecuritySchemeType.Http,

            Scheme = "bearer",

            BearerFormat = "JWT",

            In = ParameterLocation.Header,

            Description =
                "Enter the JWT access token."
        }
    );

    options.AddSecurityRequirement(
        new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,

                        Id = "Bearer"
                    }
                },

                Array.Empty<string>()
            }
        }
    );
});

// CORS configuration

var frontendOrigin =
    builder.Configuration["Frontend:Origin"]
    ?? "http://localhost:5173";

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy
            .WithOrigins(frontendOrigin)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseExceptionHandler();

// Create the first administrator only when requested

if (seedAdmin)
{
    if (!app.Environment.IsDevelopment())
    {
        throw new InvalidOperationException(
            "Administrator setup is restricted to local development."
        );
    }

    await AdminSeeder.SeedAsync(app.Services);

    return;
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();

    app.UseSwaggerUI();
}
else if (!builder.Configuration.GetValue<bool>(
    "Hosting:BehindRenderProxy"))
{
    app.UseHttpsRedirection();
}

// Middleware configuration

app.UseRouting();

app.UseCors("AllowFrontend");

app.UseRateLimiter();

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();

app.MapGet("/health", () =>
{
    return Results.Ok(new
    {
        status = "ok"
    });

}).AllowAnonymous();

app.Run();