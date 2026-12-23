using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.Models;

public class QualityInspection
{
    public int Id { get; set; }

    public int ProductionId { get; set; }

    public Production Production { get; set; } = null!;

    public DateOnly Date { get; set; }

    public decimal MoisturePercent { get; set; }

    [MaxLength(500)]
    public string Notes { get; set; } = string.Empty;
}