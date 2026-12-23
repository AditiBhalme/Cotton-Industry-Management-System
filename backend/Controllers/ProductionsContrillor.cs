using System.Data;
using CottonIndustry.Data;
using CottonIndustry.DTOs;
using CottonIndustry.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CottonIndustry.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Staff")]
public class ProductionsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public ProductionsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/Productions
    [HttpGet]
    public async Task<IActionResult> GetProductions()
    {
        var productions = await _context.Productions
            .AsNoTracking()
            .OrderByDescending(p => p.Date)
            .ThenByDescending(p => p.Id)
            .Select(p => new
            {
                p.Id,
                p.ProductId,
                ProductName = p.Product!.Name,
                p.Date,
                p.InputKg,
                p.OutputKg,
                p.WasteKg,
                p.Status
            })
            .ToListAsync();

        return Ok(productions);
    }

    // GET: api/Productions/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetProduction(int id)
    {
        var production = await _context.Productions
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new
            {
                p.Id,
                p.ProductId,
                ProductName = p.Product!.Name,
                p.Date,
                p.InputKg,
                p.OutputKg,
                p.WasteKg,
                p.Status
            })
            .FirstOrDefaultAsync();

        if (production == null)
        {
            return NotFound(new
            {
                message = "Production record not found."
            });
        }

        return Ok(production);
    }

    // POST: api/Productions
    [HttpPost]
    public async Task<IActionResult> AddProduction(
        ProductionRequest request)
    {
        return await RunStockTransaction(async () =>
        {
            // Validate production details.

            var validationError =
                ValidateProduction(request);

            if (validationError != null)
            {
                return BadRequest(new
                {
                    message = validationError
                });
            }

            // Check selected product.

            var product = await _context.Products
                .FindAsync(request.ProductId);

            if (product == null)
            {
                return BadRequest(new
                {
                    message = "Selected product does not exist."
                });
            }

            // Check available raw cotton.

            var availableStock =
                await GetAvailableRawStock();

            if (request.InputKg > availableStock)
            {
                return Conflict(new
                {
                    message =
                        $"Insufficient raw cotton stock. Available stock: {availableStock:F2} kg."
                });
            }

            // Create production record.

            var production = new Production
            {
                ProductId = request.ProductId,

                Date = request.Date,

                InputKg = request.InputKg,

                OutputKg = request.OutputKg,

                WasteKg =
                    request.InputKg - request.OutputKg,

                Status = "Pending"
            };

            _context.Productions.Add(production);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetProduction),
                new { id = production.Id },
                CreateResponse(production, product.Name)
            );
        });
    }

    // PUT: api/Productions/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateProduction(
        int id,
        ProductionRequest request)
    {
        return await RunStockTransaction(async () =>
        {
            var production = await _context.Productions
                .FindAsync(id);

            if (production == null)
            {
                return NotFound(new
                {
                    message = "Production record not found."
                });
            }

            // Only Pending production can be edited.

            if (production.Status != "Pending")
            {
                return Conflict(new
                {
                    message =
                        "Only pending production records can be edited."
                });
            }

            var validationError =
                ValidateProduction(request);

            if (validationError != null)
            {
                return BadRequest(new
                {
                    message = validationError
                });
            }

            var product = await _context.Products
                .FindAsync(request.ProductId);

            if (product == null)
            {
                return BadRequest(new
                {
                    message = "Selected product does not exist."
                });
            }

            // Exclude current production from used stock.

            var availableStock =
                await GetAvailableRawStock(id);

            if (request.InputKg > availableStock)
            {
                return Conflict(new
                {
                    message =
                        $"Insufficient raw cotton stock. Available stock: {availableStock:F2} kg."
                });
            }

            // Update production details.

            production.ProductId = request.ProductId;

            production.Date = request.Date;

            production.InputKg = request.InputKg;

            production.OutputKg = request.OutputKg;

            production.WasteKg =
                request.InputKg - request.OutputKg;

            await _context.SaveChangesAsync();

            return Ok(
                CreateResponse(production, product.Name)
            );
        });
    }

    // DELETE: api/Productions/1
    // Only Admin can delete production records.

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteProduction(int id)
    {
        return await RunStockTransaction(async () =>
        {
            var production = await _context.Productions
                .FindAsync(id);

            if (production == null)
            {
                return NotFound(new
                {
                    message = "Production record not found."
                });
            }

            // Prevent deletion of inspected production.

            if (production.Status != "Pending")
            {
                return Conflict(new
                {
                    message =
                        "Only pending production records can be deleted."
                });
            }

            _context.Productions.Remove(production);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message =
                    "Production record deleted successfully."
            });
        });
    }

    // Validate production request.

    private static string? ValidateProduction(
        ProductionRequest request)
    {
        if (request.ProductId <= 0)
        {
            return "Please select a valid product.";
        }

        if (request.Date == default)
        {
            return "Production date is required.";
        }

        if (request.InputKg <= 0)
        {
            return "Input quantity must be greater than zero.";
        }

        if (request.OutputKg <= 0)
        {
            return "Output quantity must be greater than zero.";
        }

        if (request.OutputKg > request.InputKg)
        {
            return "Output quantity cannot exceed input quantity.";
        }

        if (request.InputKg > 9999999999.99m ||
            request.OutputKg > 9999999999.99m)
        {
            return "Production quantity exceeds the allowed limit.";
        }

        if (Math.Round(request.InputKg, 2)
            != request.InputKg)
        {
            return "Input quantity can have a maximum of two decimal places.";
        }

        if (Math.Round(request.OutputKg, 2)
            != request.OutputKg)
        {
            return "Output quantity can have a maximum of two decimal places.";
        }

        return null;
    }

    // Calculate available raw cotton stock.

    private async Task<decimal> GetAvailableRawStock(
        int? excludedProductionId = null)
    {
        var totalPurchased = await _context.Purchases
            .SumAsync(p => (decimal?)p.QuantityKg) ?? 0m;

        var productionQuery =
            _context.Productions.AsQueryable();

        if (excludedProductionId.HasValue)
        {
            productionQuery = productionQuery.Where(
                p => p.Id != excludedProductionId.Value
            );
        }

        var totalUsed = await productionQuery
            .SumAsync(p => (decimal?)p.InputKg) ?? 0m;

        return totalPurchased - totalUsed;
    }

    // Prepare production API response.

    private static object CreateResponse(
        Production production,
        string productName)
    {
        return new
        {
            production.Id,

            production.ProductId,

            ProductName = productName,

            production.Date,

            production.InputKg,

            production.OutputKg,

            production.WasteKg,

            production.Status
        };
    }

    // Execute stock-related changes inside a transaction.

    private async Task<IActionResult> RunStockTransaction(
        Func<Task<IActionResult>> action)
    {
        try
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable
                );

            var result = await action();

            await transaction.CommitAsync();

            return result;
        }
        catch (PostgresException ex)
            when (ex.SqlState == "40001" ||
                  ex.SqlState == "40P01")
        {
            return Conflict(new
            {
                message =
                    "Another transaction modified the stock. Please try again."
            });
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  (pg.SqlState == "40001" ||
                   pg.SqlState == "40P01"))
        {
            return Conflict(new
            {
                message =
                    "Another transaction modified the stock. Please try again."
            });
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message =
                    "Unable to save production record. Please check related records and try again."
            });
        }
    }
}