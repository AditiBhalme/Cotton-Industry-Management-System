using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.DTOs;

public class LoginRequest
{
    [Required]
    [EmailAddress]
    [MaxLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MaxLength(128)]
    public string Password { get; set; } = string.Empty;
}

public record UserResponse(
    int Id,
    string Name,
    string Email,
    string Role
);

public record AuthResponse(
    string Token,
    DateTime ExpiresAtUtc,
    UserResponse User
);