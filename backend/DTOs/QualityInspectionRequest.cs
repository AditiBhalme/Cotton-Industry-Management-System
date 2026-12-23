using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.DTOs;

public class QualityInspectionRequest
{
    public DateOnly Date { get; set; }

    [Required]
    [Range(typeof(decimal), "0", "100")]
    public decimal? MoisturePercent { get; set; }

    [MaxLength(500)]
    public string Notes { get; set; } = string.Empty;

    [Required]
    [RegularExpression("^(Approved|Rejected)$")]
    public string Status { get; set; } = string.Empty;
}

public record InspectionResponse(
    int Id,
    DateOnly Date,
    decimal MoisturePercent,
    string Notes
);

public record QualityResponse(
    int Id,
    int ProductId,
    string ProductName,
    DateOnly Date,
    decimal InputKg,
    decimal OutputKg,
    decimal WasteKg,
    string Status,
    InspectionResponse? Inspection
);