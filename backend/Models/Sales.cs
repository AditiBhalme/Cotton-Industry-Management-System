namespace CottonIndustry.Models;

public class Sale
{
    public int Id { get; set; }

    public int CustomerId { get; set; }

    public Customer Customer { get; set; } = null!;

    public int ProductId { get; set; }

    public Product Product { get; set; } = null!;

    public DateOnly Date { get; set; }

    public decimal QuantityKg { get; set; }

    public decimal PricePerKg { get; set; }

    public decimal Total { get; set; }
}