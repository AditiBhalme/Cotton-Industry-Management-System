using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.DTOs;

public class PaymentRequest
{
    [Range(1, int.MaxValue)]
    public int? PurchaseId { get; set; }

    [Range(1, int.MaxValue)]
    public int? SaleId { get; set; }

    public DateOnly Date { get; set; }

    [Range(
        typeof(decimal),
        "0.01",
        "100000000000000"
    )]
    public decimal Amount { get; set; }

    [Required]
    [MaxLength(30)]
    public string Method { get; set; } = string.Empty;
}

public record PaymentResponse(
    int Id,
    int? PurchaseId,
    int? SaleId,
    string Type,
    string PartyName,
    DateOnly Date,
    decimal Amount,
    string Method
);

public record PaymentBalanceResponse(
    int Id,
    string PartyName,
    DateOnly Date,
    decimal Total,
    decimal Paid,
    decimal Balance
);