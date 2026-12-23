using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.DTOs;

public class CreateUserRequest
{
    [Required]
    [MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [MaxLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [StringLength(128, MinimumLength = 12)]
    public string Password { get; set; } = string.Empty;

    [Required]
    [RegularExpression("^(Admin|Staff)$")]
    public string Role { get; set; } = "Staff";
}

public class UpdateUserStatusRequest
{
    [Required]
    public bool? IsActive { get; set; }
}

public record UserAccountResponse(
    int Id,
    string Name,
    string Email,
    string Role,
    bool IsActive
);