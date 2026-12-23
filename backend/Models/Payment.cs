using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.Models;

public class Payment
{
    public int Id { get; set; }

    public int? PurchaseId { get; set; }

    public Purchase? Purchase { get; set; }

    public int? SaleId { get; set; }

    public Sale? Sale { get; set; }

    public DateOnly Date { get; set; }

    public decimal Amount { get; set; }

    [Required]
    [MaxLength(30)]
    public string Method { get; set; } = string.Empty;
}