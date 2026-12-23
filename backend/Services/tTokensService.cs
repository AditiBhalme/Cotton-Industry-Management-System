using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.IdentityModel.Tokens;
using CottonIndustry.Models;
using CottonIndustry.DTOs;

namespace CottonIndustry.Services;

public class JwtTokenService
{
    private readonly IConfiguration _configuration;

    public JwtTokenService(
        IConfiguration configuration
    )
    {
        _configuration = configuration;
    }

    public AuthResponse CreateToken(AppUser user)
    {
        var keyValue = _configuration["Jwt:Key"]
            ?? throw new InvalidOperationException(
                "JWT key is missing."
            );

        var key = new SymmetricSecurityKey(
            Convert.FromBase64String(keyValue)
        );

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256
        );

        var now = DateTime.UtcNow;

        // Token is valid for 30 minutes

        var expiresAt = now.AddMinutes(30);

        var claims = new List<Claim>
        {
            new Claim(
                JwtRegisteredClaimNames.Sub,
                user.Id.ToString()
            ),

            new Claim(
                "name",
                user.Name
            ),

            new Claim(
                "email",
                user.Email
            ),

            new Claim(
                "role",
                user.Role
            ),

            new Claim(
                JwtRegisteredClaimNames.Jti,
                Guid.NewGuid().ToString()
            ),

            new Claim(
                JwtRegisteredClaimNames.Iat,
                new DateTimeOffset(now)
                    .ToUnixTimeSeconds()
                    .ToString(),
                ClaimValueTypes.Integer64
            )
        };

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],

            audience: _configuration["Jwt:Audience"],

            claims: claims,

            notBefore: now,

            expires: expiresAt,

            signingCredentials: credentials
        );

        var tokenString = new JwtSecurityTokenHandler()
            .WriteToken(token);

        return new AuthResponse(
            tokenString,

            expiresAt,

            new UserResponse(
                user.Id,
                user.Name,
                user.Email,
                user.Role
            )
        );
    }
}