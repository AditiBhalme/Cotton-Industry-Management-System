using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.Models;

public class InventorySetting
{
    [Key]
    public int Id { get; set; }

    public decimal ReorderLevelKg { get; set; } = 100;
}