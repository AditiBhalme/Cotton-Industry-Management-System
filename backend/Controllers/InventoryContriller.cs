using System.Data;
using CottonIndustry.Data;
using CottonIndustry.DTOs;
using CottonIndustry.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CottonIndustry.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Staff")]
public class InventoryController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public InventoryController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/Inventory
    [HttpGet]
    public async Task<IActionResult> GetInventory()
    {
        // Read all inventory values from a consistent
        // database snapshot.

        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.RepeatableRead
            );

        // Calculate total purchased raw cotton.

        var totalPurchased = await _context.Purchases
            .SumAsync(p => (decimal?)p.QuantityKg) ?? 0m;

        // Calculate raw cotton used in production.

        var totalUsed = await _context.Productions
            .SumAsync(p => (decimal?)p.InputKg) ?? 0m;

        // Calculate available raw cotton.

        var rawStock = totalPurchased - totalUsed;

        // Get reorder level from database.

        var reorderLevel = await _context.InventorySettings
            .AsNoTracking()
            .Where(s => s.Id == 1)
            .Select(s => (decimal?)s.ReorderLevelKg)
            .FirstOrDefaultAsync() ?? 100m;

        // Calculate individual finished product stock.

        var productStocks = await _context.Products
            .AsNoTracking()
            .OrderBy(p => p.Name)
            .Select(product => new
            {
                product.Id,

                product.Name,

                StockKg =
                    (
                        _context.Productions
                            .Where(p =>
                                p.ProductId == product.Id &&
                                p.Status == "Approved"
                            )
                            .Sum(p => (decimal?)p.OutputKg)
                        ?? 0m
                    )
                    -
                    (
                        _context.Sales
                            .Where(s =>
                                s.ProductId == product.Id
                            )
                            .Sum(s => (decimal?)s.QuantityKg)
                        ?? 0m
                    )
            })
            .ToListAsync();

        // Calculate total finished product stock.

        var finishedStock = productStocks
            .Sum(p => p.StockKg);

        // Check low-stock condition.

        var lowStock = rawStock <= reorderLevel;

        await transaction.CommitAsync();

        // Return inventory information.

        return Ok(new
        {
            totalPurchased,
            totalUsed,
            rawStock,
            finishedStock,
            reorderLevel,
            lowStock,
            productStocks
        });
    }

    // PUT: api/Inventory/reorder-level
    // Only Admin can update the reorder level.

    [HttpPut("reorder-level")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateReorderLevel(
        ReorderLevelRequest request)
    {
        // Validate reorder level.

        if (request.ReorderLevelKg is not decimal reorderLevel)
        {
            return BadRequest(new
            {
                message = "Reorder level is required."
            });
        }

        if (reorderLevel < 0)
        {
            return BadRequest(new
            {
                message =
                    "Reorder level cannot be negative."
            });
        }

        if (reorderLevel > 100000000m)
        {
            return BadRequest(new
            {
                message =
                    "Reorder level exceeds the allowed limit."
            });
        }

        if (Math.Round(reorderLevel, 2) != reorderLevel)
        {
            return BadRequest(new
            {
                message =
                    "Reorder level can have a maximum of two decimal places."
            });
        }

        // Find existing inventory settings.

        var setting = await _context.InventorySettings
            .FindAsync(1);

        if (setting == null)
        {
            setting = new InventorySetting
            {
                Id = 1,
                ReorderLevelKg = reorderLevel
            };

            _context.InventorySettings.Add(setting);
        }
        else
        {
            setting.ReorderLevelKg = reorderLevel;
        }

        // Save the updated reorder level.

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to update reorder level."
            });
        }

        return Ok(new
        {
            message =
                "Reorder level updated successfully.",

            reorderLevel = setting.ReorderLevelKg
        });
    }
}