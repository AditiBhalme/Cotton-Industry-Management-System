using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.DTOs;

public class ProductRequest
{
    [Required]
    [MaxLength(120)]
    public string Name { get; set; } = string.Empty;
}