using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.DTOs;

public class ProductionRequest
{
    [Range(1, int.MaxValue)]
    public int ProductId { get; set; }

    public DateOnly Date { get; set; }

    [Range(typeof(decimal), "0.01", "100000000")]
    public decimal InputKg { get; set; }

    [Range(typeof(decimal), "0", "100000000")]
    public decimal OutputKg { get; set; }
}

public record ProductionResponse(
    int Id,
    int ProductId,
    string ProductName,
    DateOnly Date,
    decimal InputKg,
    decimal OutputKg,
    decimal WasteKg,
    string Status
);
