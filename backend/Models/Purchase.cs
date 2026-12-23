using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.Models;

public class Purchase
{
    [Key]
    public int Id { get; set; }

    public int SupplierId { get; set; }

    public Supplier Supplier { get; set; } = null!;

    public DateOnly Date { get; set; }

    public decimal QuantityKg { get; set; }

    public decimal PricePerKg { get; set; }

    public decimal Total { get; set; }
}