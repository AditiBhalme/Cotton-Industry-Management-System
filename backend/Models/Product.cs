using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.Models;

public class Product
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(120)]
    public string Name { get; set; } = string.Empty;
}