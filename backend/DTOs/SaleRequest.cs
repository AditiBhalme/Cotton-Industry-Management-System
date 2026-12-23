using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.DTOs;

public class SaleRequest
{
    [Range(1, int.MaxValue)]
    public int CustomerId { get; set; }

    [Range(1, int.MaxValue)]
    public int ProductId { get; set; }

    public DateOnly Date { get; set; }

    [Range(typeof(decimal), "0.01", "100000000")]
    public decimal QuantityKg { get; set; }

    [Range(typeof(decimal), "0.01", "1000000")]
    public decimal PricePerKg { get; set; }
}

public record SaleResponse(
    int Id,
    int CustomerId,
    string CustomerName,
    int ProductId,
    string ProductName,
    DateOnly Date,
    decimal QuantityKg,
    decimal PricePerKg,
    decimal Total
);