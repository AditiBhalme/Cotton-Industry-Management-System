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
public class SalesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public SalesController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/Sales
    [HttpGet]
    public async Task<IActionResult> GetSales()
    {
        var sales = await _context.Sales
            .AsNoTracking()
            .OrderByDescending(s => s.Date)
            .ThenByDescending(s => s.Id)
            .Select(s => new
            {
                s.Id,

                s.CustomerId,

                CustomerName = s.Customer!.Name,

                s.ProductId,

                ProductName = s.Product!.Name,

                s.Date,

                s.QuantityKg,

                s.PricePerKg,

                s.Total
            })
            .ToListAsync();

        return Ok(sales);
    }

    // GET: api/Sales/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetSale(int id)
    {
        var sale = await _context.Sales
            .AsNoTracking()
            .Where(s => s.Id == id)
            .Select(s => new
            {
                s.Id,

                s.CustomerId,

                CustomerName = s.Customer!.Name,

                s.ProductId,

                ProductName = s.Product!.Name,

                s.Date,

                s.QuantityKg,

                s.PricePerKg,

                s.Total
            })
            .FirstOrDefaultAsync();

        if (sale == null)
        {
            return NotFound(new
            {
                message = "Sale record not found."
            });
        }

        return Ok(sale);
    }

    // POST: api/Sales
    [HttpPost]
    public async Task<IActionResult> AddSale(
        SaleRequest request)
    {
        return await RunStockTransaction(async () =>
        {
            // Validate sale details.

            var validationError = ValidateSale(request);

            if (validationError != null)
            {
                return BadRequest(new
                {
                    message = validationError
                });
            }

            // Check selected customer.

            var customer = await _context.Customers
                .FindAsync(request.CustomerId);

            if (customer == null)
            {
                return BadRequest(new
                {
                    message = "Selected customer does not exist."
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

            // Check available finished product stock.

            var availableStock =
                await GetAvailableStock(request.ProductId);

            if (request.QuantityKg > availableStock)
            {
                return Conflict(new
                {
                    message =
                        $"Insufficient product stock. Available stock: {availableStock:F2} kg."
                });
            }

            // Calculate total sale amount.

            var total = Math.Round(
                request.QuantityKg * request.PricePerKg,

                2,

                MidpointRounding.AwayFromZero
            );

            // Create sale record.

            var sale = new Sale
            {
                CustomerId = request.CustomerId,

                ProductId = request.ProductId,

                Date = request.Date,

                QuantityKg = request.QuantityKg,

                PricePerKg = request.PricePerKg,

                Total = total
            };

            _context.Sales.Add(sale);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetSale),

                new { id = sale.Id },

                CreateResponse(
                    sale,
                    customer.Name,
                    product.Name
                )
            );
        });
    }

    // PUT: api/Sales/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateSale(
        int id,
        SaleRequest request)
    {
        return await RunStockTransaction(async () =>
        {
            // Find existing sale.

            var sale = await _context.Sales
                .FindAsync(id);

            if (sale == null)
            {
                return NotFound(new
                {
                    message = "Sale record not found."
                });
            }

            // Check linked payment records.

            var hasPayments = await _context.Payments
                .AnyAsync(p => p.SaleId == id);

            if (hasPayments)
            {
                return Conflict(new
                {
                    message =
                        "This sale cannot be edited because payments are linked to it."
                });
            }

            // Validate sale details.

            var validationError = ValidateSale(request);

            if (validationError != null)
            {
                return BadRequest(new
                {
                    message = validationError
                });
            }

            // Find selected customer.

            var customer = await _context.Customers
                .FindAsync(request.CustomerId);

            if (customer == null)
            {
                return BadRequest(new
                {
                    message = "Selected customer does not exist."
                });
            }

            // Find selected product.

            var product = await _context.Products
                .FindAsync(request.ProductId);

            if (product == null)
            {
                return BadRequest(new
                {
                    message = "Selected product does not exist."
                });
            }

            // Check stock excluding the current sale.

            var availableStock = await GetAvailableStock(
                request.ProductId,
                id
            );

            if (request.QuantityKg > availableStock)
            {
                return Conflict(new
                {
                    message =
                        $"Insufficient product stock. Available stock: {availableStock:F2} kg."
                });
            }

            // Update sale details.

            sale.CustomerId = request.CustomerId;

            sale.ProductId = request.ProductId;

            sale.Date = request.Date;

            sale.QuantityKg = request.QuantityKg;

            sale.PricePerKg = request.PricePerKg;

            sale.Total = Math.Round(
                request.QuantityKg * request.PricePerKg,

                2,

                MidpointRounding.AwayFromZero
            );

            await _context.SaveChangesAsync();

            return Ok(
                CreateResponse(
                    sale,
                    customer.Name,
                    product.Name
                )
            );
        });
    }

    // DELETE: api/Sales/1
    // Only Admin can delete sale records.

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteSale(int id)
    {
        return await RunStockTransaction(async () =>
        {
            var sale = await _context.Sales
                .FindAsync(id);

            if (sale == null)
            {
                return NotFound(new
                {
                    message = "Sale record not found."
                });
            }

            // Check linked payment records.

            var hasPayments = await _context.Payments
                .AnyAsync(p => p.SaleId == id);

            if (hasPayments)
            {
                return Conflict(new
                {
                    message =
                        "This sale cannot be deleted because payments are linked to it."
                });
            }

            // Delete the sale record.

            _context.Sales.Remove(sale);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Sale deleted successfully."
            });
        });
    }

    // Validate sale information.

    private static string? ValidateSale(
        SaleRequest request)
    {
        if (request.CustomerId <= 0)
        {
            return "Please select a valid customer.";
        }

        if (request.ProductId <= 0)
        {
            return "Please select a valid product.";
        }

        if (request.Date == default)
        {
            return "Sale date is required.";
        }

        if (request.QuantityKg <= 0)
        {
            return "Sale quantity must be greater than zero.";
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
            return "Sale total exceeds the allowed limit.";
        }

        if (total <= 0)
        {
            return "Sale total must be greater than zero.";
        }

        return null;
    }

    // Calculate available finished product stock.

    private async Task<decimal> GetAvailableStock(
        int productId,
        int? excludedSaleId = null)
    {
        // Only approved production contributes to stock.

        var totalProduced = await _context.Productions
            .Where(p =>
                p.ProductId == productId &&
                p.Status == "Approved"
            )
            .SumAsync(p => (decimal?)p.OutputKg) ?? 0m;

        // Calculate total sold quantity.

        var salesQuery = _context.Sales
            .Where(s => s.ProductId == productId);

        if (excludedSaleId.HasValue)
        {
            salesQuery = salesQuery.Where(
                s => s.Id != excludedSaleId.Value
            );
        }

        var totalSold = await salesQuery
            .SumAsync(s => (decimal?)s.QuantityKg) ?? 0m;

        return totalProduced - totalSold;
    }

    // Prepare sale response.

    private static object CreateResponse(
        Sale sale,
        string customerName,
        string productName)
    {
        return new
        {
            sale.Id,

            sale.CustomerId,

            CustomerName = customerName,

            sale.ProductId,

            ProductName = productName,

            sale.Date,

            sale.QuantityKg,

            sale.PricePerKg,

            sale.Total
        };
    }

    // Execute stock-related operations inside a transaction.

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
                    "Unable to save sale record. Please check related records and try again."
            });
        }
    }
}