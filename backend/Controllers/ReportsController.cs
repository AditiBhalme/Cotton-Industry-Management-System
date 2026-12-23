using System.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CottonIndustry.Data;

namespace CottonIndustry.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReportsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public ReportsController(
        ApplicationDbContext context
    )
    {
        _context = context;
    }

    // GET: api/Reports?from=2026-12-01&to=2026-12-31

    [HttpGet]
    public async Task<IActionResult> GetReports(
        [FromQuery] DateOnly? from,
        [FromQuery] DateOnly? to
    )
    {
        if (
            from.HasValue &&
            to.HasValue &&
            from.Value > to.Value
        )
        {
            return BadRequest(new
            {
                message = "Start date cannot be after end date."
            });
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.RepeatableRead
            );

        // Create report queries

        var purchaseQuery = _context.Purchases
            .AsNoTracking();

        var salesQuery = _context.Sales
            .AsNoTracking();

        var productionQuery = _context.Productions
            .AsNoTracking();

        var paymentQuery = _context.Payments
            .AsNoTracking();

        var qualityQuery = _context.QualityInspections
            .AsNoTracking();

        // Apply start date filter

        if (from.HasValue)
        {
            var startDate = from.Value;

            purchaseQuery = purchaseQuery
                .Where(p => p.Date >= startDate);

            salesQuery = salesQuery
                .Where(s => s.Date >= startDate);

            productionQuery = productionQuery
                .Where(p => p.Date >= startDate);

            paymentQuery = paymentQuery
                .Where(p => p.Date >= startDate);

            qualityQuery = qualityQuery
                .Where(q => q.Date >= startDate);
        }

        // Apply end date filter

        if (to.HasValue)
        {
            var endDate = to.Value;

            purchaseQuery = purchaseQuery
                .Where(p => p.Date <= endDate);

            salesQuery = salesQuery
                .Where(s => s.Date <= endDate);

            productionQuery = productionQuery
                .Where(p => p.Date <= endDate);

            paymentQuery = paymentQuery
                .Where(p => p.Date <= endDate);

            qualityQuery = qualityQuery
                .Where(q => q.Date <= endDate);
        }

        // Purchase report

        var purchases = await purchaseQuery
            .OrderByDescending(p => p.Date)
            .ThenByDescending(p => p.Id)
            .Select(p => new
            {
                p.Id,

                p.Date,

                supplierName = p.Supplier.Name,

                p.QuantityKg,

                p.PricePerKg,

                p.Total
            })
            .ToListAsync();

        // Sales report

        var sales = await salesQuery
            .OrderByDescending(s => s.Date)
            .ThenByDescending(s => s.Id)
            .Select(s => new
            {
                s.Id,

                s.Date,

                customerName = s.Customer.Name,

                productName = s.Product.Name,

                s.QuantityKg,

                s.PricePerKg,

                s.Total
            })
            .ToListAsync();

        // Production report

        var productions = await productionQuery
            .OrderByDescending(p => p.Date)
            .ThenByDescending(p => p.Id)
            .Select(p => new
            {
                p.Id,

                p.Date,

                productName = p.Product.Name,

                p.InputKg,

                p.OutputKg,

                p.WasteKg,

                p.Status
            })
            .ToListAsync();

        // Payment report

        var payments = await paymentQuery
            .OrderByDescending(p => p.Date)
            .ThenByDescending(p => p.Id)
            .Select(p => new
            {
                p.Id,

                p.Date,

                type = p.PurchaseId != null
                    ? "Supplier"
                    : "Customer",

                partyName = p.PurchaseId != null
                    ? p.Purchase!.Supplier.Name
                    : p.Sale!.Customer.Name,

                transactionId = p.PurchaseId ?? p.SaleId,

                p.Amount,

                p.Method
            })
            .ToListAsync();

        // Quality inspection report

        var qualityInspections = await qualityQuery
            .OrderByDescending(q => q.Date)
            .ThenByDescending(q => q.Id)
            .Select(q => new
            {
                q.Id,

                q.ProductionId,

                q.Date,

                productName = q.Production.Product.Name,

                q.MoisturePercent,

                status = q.Production.Status,

                q.Notes
            })
            .ToListAsync();

        // Current raw cotton stock

        var totalPurchasedKg = await _context.Purchases
            .SumAsync(p => (decimal?)p.QuantityKg) ?? 0m;

        var totalUsedKg = await _context.Productions
            .SumAsync(p => (decimal?)p.InputKg) ?? 0m;

        var rawStock = totalPurchasedKg - totalUsedKg;

        // Current finished product stock

        var inventory = await _context.Products
            .AsNoTracking()
            .OrderBy(p => p.Name)
            .Select(product => new
            {
                type = "Finished Product",

                name = product.Name,

                stockKg =

                    (_context.Productions
                        .Where(p =>
                            p.ProductId == product.Id &&
                            p.Status == "Approved"
                        )
                        .Sum(p => (decimal?)p.OutputKg) ?? 0m)

                    -

                    (_context.Sales
                        .Where(s =>
                            s.ProductId == product.Id
                        )
                        .Sum(s => (decimal?)s.QuantityKg) ?? 0m)
            })
            .ToListAsync();

        var finishedStock = inventory
            .Sum(item => item.stockKg);

        inventory.Insert(0, new
        {
            type = "Raw Material",

            name = "Raw Cotton",

            stockKg = rawStock
        });

        // Report summary

        var summary = new
        {
            purchaseAmount = purchases.Sum(
                p => p.Total
            ),

            salesAmount = sales.Sum(
                s => s.Total
            ),

            purchasedKg = purchases.Sum(
                p => p.QuantityKg
            ),

            soldKg = sales.Sum(
                s => s.QuantityKg
            ),

            productionInputKg = productions.Sum(
                p => p.InputKg
            ),

            productionOutputKg = productions.Sum(
                p => p.OutputKg
            ),

            wasteKg = productions.Sum(
                p => p.WasteKg
            ),

            supplierPaid = payments
                .Where(p => p.type == "Supplier")
                .Sum(p => p.Amount),

            customerReceived = payments
                .Where(p => p.type == "Customer")
                .Sum(p => p.Amount),

            totalInspections = qualityInspections.Count,

            approvedInspections = qualityInspections
                .Count(q => q.status == "Approved"),

            rejectedInspections = qualityInspections
                .Count(q => q.status == "Rejected"),

            rawStock,

            finishedStock
        };

        await transaction.CommitAsync();

        return Ok(new
        {
            from,

            to,

            summary,

            purchases,

            sales,

            productions,

            payments,

            qualityInspections,

            inventory
        });
    }
}