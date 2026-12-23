using System.Data;
using System.Globalization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CottonIndustry.Data;

namespace CottonIndustry.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class DashboardController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public DashboardController(
        ApplicationDbContext context
    )
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetDashboard()
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.RepeatableRead
            );

        // Supplier, Customer and Employee counts

        var totalSuppliers = await _context.Suppliers
            .CountAsync();

        var totalCustomers = await _context.Customers
            .CountAsync();

        var totalEmployees = await _context.Employees
            .CountAsync();

        var totalProducts = await _context.Products
            .CountAsync();

        // Purchase statistics

        var totalPurchaseAmount = await _context.Purchases
            .SumAsync(p => (decimal?)p.Total) ?? 0m;

        var totalPurchasedKg = await _context.Purchases
            .SumAsync(p => (decimal?)p.QuantityKg) ?? 0m;

        // Sales statistics

        var totalSalesAmount = await _context.Sales
            .SumAsync(s => (decimal?)s.Total) ?? 0m;

        var totalSoldKg = await _context.Sales
            .SumAsync(s => (decimal?)s.QuantityKg) ?? 0m;

        // Production statistics

        var totalProductionRecords =
            await _context.Productions.CountAsync();

        var totalInputKg = await _context.Productions
            .SumAsync(p => (decimal?)p.InputKg) ?? 0m;

        var totalOutputKg = await _context.Productions
            .SumAsync(p => (decimal?)p.OutputKg) ?? 0m;

        var totalWasteKg = await _context.Productions
            .SumAsync(p => (decimal?)p.WasteKg) ?? 0m;

        var approvedOutputKg = await _context.Productions
            .Where(p => p.Status == "Approved")
            .SumAsync(p => (decimal?)p.OutputKg) ?? 0m;

        // Inventory statistics

        var rawStock = totalPurchasedKg - totalInputKg;

        var finishedStock = approvedOutputKg - totalSoldKg;

        var inventorySetting = await _context.InventorySettings
            .AsNoTracking()
            .SingleAsync(s => s.Id == 1);

        var reorderLevel =
            inventorySetting.ReorderLevelKg;

        var lowStock = rawStock <= reorderLevel;

        // Quality statistics

        var pendingProductions = await _context.Productions
            .CountAsync(p => p.Status == "Pending");

        var approvedProductions = await _context.Productions
            .CountAsync(p => p.Status == "Approved");

        var rejectedProductions = await _context.Productions
            .CountAsync(p => p.Status == "Rejected");

        // Payment statistics

        var totalPaid = await _context.Payments
            .Where(p => p.PurchaseId != null)
            .SumAsync(p => (decimal?)p.Amount) ?? 0m;

        var totalReceived = await _context.Payments
            .Where(p => p.SaleId != null)
            .SumAsync(p => (decimal?)p.Amount) ?? 0m;

        var totalPayable = totalPurchaseAmount - totalPaid;

        var totalReceivable = totalSalesAmount - totalReceived;

        // Last six calendar months

        var today = DateOnly.FromDateTime(DateTime.Today);

        var currentMonth = new DateOnly(
            today.Year,
            today.Month,
            1
        );

        var firstMonth = currentMonth.AddMonths(-5);

        var endMonth = currentMonth.AddMonths(1);

        var monthlyPurchases = await _context.Purchases
            .Where(p =>
                p.Date >= firstMonth &&
                p.Date < endMonth
            )
            .GroupBy(p => new
            {
                p.Date.Year,
                p.Date.Month
            })
            .Select(group => new
            {
                group.Key.Year,

                group.Key.Month,

                Amount = group.Sum(p => p.Total)
            })
            .ToListAsync();

        var monthlySales = await _context.Sales
            .Where(s =>
                s.Date >= firstMonth &&
                s.Date < endMonth
            )
            .GroupBy(s => new
            {
                s.Date.Year,
                s.Date.Month
            })
            .Select(group => new
            {
                group.Key.Year,

                group.Key.Month,

                Amount = group.Sum(s => s.Total)
            })
            .ToListAsync();

        var monthlyData = Enumerable
            .Range(0, 6)
            .Select(index =>
            {
                var month = firstMonth.AddMonths(index);

                var purchaseAmount = monthlyPurchases
                    .FirstOrDefault(p =>
                        p.Year == month.Year &&
                        p.Month == month.Month
                    )?.Amount ?? 0m;

                var salesAmount = monthlySales
                    .FirstOrDefault(s =>
                        s.Year == month.Year &&
                        s.Month == month.Month
                    )?.Amount ?? 0m;

                return new
                {
                    month = month.ToString(
                        "MMM yyyy",
                        CultureInfo.InvariantCulture
                    ),

                    purchases = purchaseAmount,

                    sales = salesAmount
                };
            })
            .ToList();

        // Recent purchase records

        var recentPurchases = await _context.Purchases
            .AsNoTracking()
            .OrderByDescending(p => p.Date)
            .ThenByDescending(p => p.Id)
            .Take(5)
            .Select(p => new
            {
                p.Id,

                p.Date,

                supplierName = p.Supplier.Name,

                p.QuantityKg,

                p.Total
            })
            .ToListAsync();

        // Recent sales records

        var recentSales = await _context.Sales
            .AsNoTracking()
            .OrderByDescending(s => s.Date)
            .ThenByDescending(s => s.Id)
            .Take(5)
            .Select(s => new
            {
                s.Id,

                s.Date,

                customerName = s.Customer.Name,

                productName = s.Product.Name,

                s.QuantityKg,

                s.Total
            })
            .ToListAsync();

        await transaction.CommitAsync();

        return Ok(new
        {
            totalSuppliers,

            totalCustomers,

            totalEmployees,

            totalProducts,

            totalPurchaseAmount,

            totalSalesAmount,

            totalPurchasedKg,

            totalSoldKg,

            totalProductionRecords,

            totalInputKg,

            totalOutputKg,

            totalWasteKg,

            approvedOutputKg,

            rawStock,

            finishedStock,

            reorderLevel,

            lowStock,

            pendingProductions,

            approvedProductions,

            rejectedProductions,

            totalPaid,

            totalReceived,

            totalPayable,

            totalReceivable,

            monthlyData,

            recentPurchases,

            recentSales
        });
    }
}