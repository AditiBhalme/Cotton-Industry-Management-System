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
public class PurchasesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public PurchasesController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/Purchases
    [HttpGet]
    public async Task<IActionResult> GetPurchases()
    {
        var purchases = await _context.Purchases
            .AsNoTracking()
            .OrderByDescending(p => p.Date)
            .ThenByDescending(p => p.Id)
            .Select(p => new
            {
                p.Id,
                p.SupplierId,
                SupplierName = p.Supplier!.Name,
                p.Date,
                p.QuantityKg,
                p.PricePerKg,
                p.Total
            })
            .ToListAsync();

        return Ok(purchases);
    }

    // GET: api/Purchases/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetPurchase(int id)
    {
        var purchase = await _context.Purchases
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new
            {
                p.Id,
                p.SupplierId,
                SupplierName = p.Supplier!.Name,
                p.Date,
                p.QuantityKg,
                p.PricePerKg,
                p.Total
            })
            .FirstOrDefaultAsync();

        if (purchase == null)
        {
            return NotFound(new
            {
                message = "Purchase not found."
            });
        }

        return Ok(purchase);
    }

    // POST: api/Purchases
    [HttpPost]
    public async Task<IActionResult> AddPurchase(
        PurchaseRequest request)
    {
        return await RunStockTransaction(async () =>
        {
            var validationError = ValidatePurchase(request);

            if (validationError != null)
            {
                return BadRequest(new
                {
                    message = validationError
                });
            }

            var supplier = await _context.Suppliers
                .FindAsync(request.SupplierId);

            if (supplier == null)
            {
                return BadRequest(new
                {
                    message = "Selected supplier does not exist."
                });
            }

            var total = Math.Round(
                request.QuantityKg * request.PricePerKg,
                2,
                MidpointRounding.AwayFromZero
            );

            var purchase = new Purchase
            {
                SupplierId = request.SupplierId,
                Date = request.Date,
                QuantityKg = request.QuantityKg,
                PricePerKg = request.PricePerKg,
                Total = total
            };

            _context.Purchases.Add(purchase);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetPurchase),
                new { id = purchase.Id },
                new
                {
                    purchase.Id,
                    purchase.SupplierId,
                    SupplierName = supplier.Name,
                    purchase.Date,
                    purchase.QuantityKg,
                    purchase.PricePerKg,
                    purchase.Total
                }
            );
        });
    }

    // PUT: api/Purchases/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdatePurchase(
        int id,
        PurchaseRequest request)
    {
        return await RunStockTransaction(async () =>
        {
            var purchase = await _context.Purchases
                .FindAsync(id);

            if (purchase == null)
            {
                return NotFound(new
                {
                    message = "Purchase not found."
                });
            }

            // Check linked payment records.

            var hasPayments = await _context.Payments
                .AnyAsync(p => p.PurchaseId == id);

            if (hasPayments)
            {
                return Conflict(new
                {
                    message =
                        "This purchase cannot be edited because payments are linked to it."
                });
            }

            var validationError = ValidatePurchase(request);

            if (validationError != null)
            {
                return BadRequest(new
                {
                    message = validationError
                });
            }

            var supplier = await _context.Suppliers
                .FindAsync(request.SupplierId);

            if (supplier == null)
            {
                return BadRequest(new
                {
                    message = "Selected supplier does not exist."
                });
            }

            // Check available raw cotton stock.

            var hasSufficientStock = await HasSufficientStock(
                id,
                request.QuantityKg
            );

            if (!hasSufficientStock)
            {
                return Conflict(new
                {
                    message =
                        "Purchase quantity cannot be reduced because cotton has already been used in production."
                });
            }

            purchase.SupplierId = request.SupplierId;

            purchase.Date = request.Date;

            purchase.QuantityKg = request.QuantityKg;

            purchase.PricePerKg = request.PricePerKg;

            purchase.Total = Math.Round(
                request.QuantityKg * request.PricePerKg,
                2,
                MidpointRounding.AwayFromZero
            );

            await _context.SaveChangesAsync();

            return Ok(new
            {
                purchase.Id,
                purchase.SupplierId,
                SupplierName = supplier.Name,
                purchase.Date,
                purchase.QuantityKg,
                purchase.PricePerKg,
                purchase.Total
            });
        });
    }

    // DELETE: api/Purchases/1
    // Only Admin can delete purchase records.

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeletePurchase(int id)
    {
        return await RunStockTransaction(async () =>
        {
            var purchase = await _context.Purchases
                .FindAsync(id);

            if (purchase == null)
            {
                return NotFound(new
                {
                    message = "Purchase not found."
                });
            }

            // Prevent deletion if payments are linked.

            var hasPayments = await _context.Payments
                .AnyAsync(p => p.PurchaseId == id);

            if (hasPayments)
            {
                return Conflict(new
                {
                    message =
                        "This purchase cannot be deleted because payments are linked to it."
                });
            }

            // Prevent negative raw cotton stock.

            var hasSufficientStock = await HasSufficientStock(
                id,
                0
            );

            if (!hasSufficientStock)
            {
                return Conflict(new
                {
                    message =
                        "This purchase cannot be deleted because cotton has already been used in production."
                });
            }

            _context.Purchases.Remove(purchase);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Purchase deleted successfully."
            });
        });
    }

    // Validate purchase information.

    private static string? ValidatePurchase(
        PurchaseRequest request)
    {
        if (request.SupplierId <= 0)
        {
            return "Please select a valid supplier.";
        }

        if (request.Date == default)
        {
            return "Purchase date is required.";
        }

        if (request.QuantityKg <= 0)
        {
            return "Purchase quantity must be greater than zero.";
        }

        if (request.PricePerKg <= 0)
        {
            return "Price per kg must be greater than zero.";
        }

        if (request.QuantityKg > 9999999999.99m ||
            request.PricePerKg > 9999999999.99m)
        {
            return "Quantity or price exceeds the allowed limit.";
        }

        if (Math.Round(request.QuantityKg, 2)
            != request.QuantityKg)
        {
            return "Quantity can have a maximum of two decimal places.";
        }

        if (Math.Round(request.PricePerKg, 2)
            != request.PricePerKg)
        {
            return "Price can have a maximum of two decimal places.";
        }

        var total = Math.Round(
            request.QuantityKg * request.PricePerKg,
            2,
            MidpointRounding.AwayFromZero
        );

        if (total > 9999999999999999.99m)
        {
            return "Purchase total exceeds the allowed limit.";
        }

        if (total <= 0)
        {
            return "Purchase total must be greater than zero.";
        }

        return null;
    }

    // Check whether sufficient raw cotton remains.

    private async Task<bool> HasSufficientStock(
        int purchaseId,
        decimal newQuantity)
    {
        var otherPurchases = await _context.Purchases
            .Where(p => p.Id != purchaseId)
            .SumAsync(p => (decimal?)p.QuantityKg) ?? 0m;

        var productionUsed = await _context.Productions
            .SumAsync(p => (decimal?)p.InputKg) ?? 0m;

        var availableStock =
            otherPurchases + newQuantity - productionUsed;

        return availableStock >= 0;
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
                    "Unable to save the purchase record. Please check related records and try again."
            });
        }
    }
}