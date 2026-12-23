using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.Models;

public class Production
{
    public int Id { get; set; }

    public int ProductId { get; set; }

    public Product Product { get; set; } = null!;

    public DateOnly Date { get; set; }

    public decimal InputKg { get; set; }

    public decimal OutputKg { get; set; }

    public decimal WasteKg { get; set; }

    [Required]
    [MaxLength(20)]
    public string Status { get; set; } = "Pending";

    public QualityInspection? Inspection { get; set; }
}