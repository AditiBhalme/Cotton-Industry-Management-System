using System.ComponentModel.DataAnnotations;

namespace CottonIndustry.DTOs;

public class ReorderLevelRequest
{
    [Required]
    [Range(typeof(decimal), "0", "100000000")]
    public decimal? ReorderLevelKg { get; set; }
}