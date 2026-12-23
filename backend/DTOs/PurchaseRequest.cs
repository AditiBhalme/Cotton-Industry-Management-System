using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.DTOs;

public class PurchaseRequest
{
    [Range(1, int.MaxValue)]
    public int SupplierId { get; set; }

    public DateOnly Date { get; set; }

    [Range(typeof(decimal), "0.01", "100000000")]
    public decimal QuantityKg { get; set; }

    [Range(typeof(decimal), "0.01", "1000000")]
    public decimal PricePerKg { get; set; }
}

public record PurchaseResponse(
    int Id,
    int SupplierId,
    string SupplierName,
    DateOnly Date,
    decimal QuantityKg,
    decimal PricePerKg,
    decimal Total
);