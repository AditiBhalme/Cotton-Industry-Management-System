using System.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CottonIndustry.Data;
using CottonIndustry.Models;
using CottonIndustry.DTOs;
using Npgsql;

namespace CottonIndustry.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class PaymentsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    private static readonly string[] AllowedMethods =
    {
        "Cash",
        "UPI",
        "Bank Transfer",
        "Cheque"
    };

    public PaymentsController(
        ApplicationDbContext context
    )
    {
        _context = context;
    }

    // Convert payment records to response DTO

    private static IQueryable<PaymentResponse> ProjectPayments(
        IQueryable<Payment> payments
    )
    {
        return payments.Select(p => new PaymentResponse(
            p.Id,
            p.PurchaseId,
            p.SaleId,

            p.PurchaseId != null
                ? "Supplier"
                : "Customer",

            p.PurchaseId != null
                ? p.Purchase!.Supplier.Name
                : p.Sale!.Customer.Name,

            p.Date,
            p.Amount,
            p.Method
        ));
    }

    // Validate payment request

    private static string? ValidateRequest(
        PaymentRequest request
    )
    {
        if (
            request.PurchaseId.HasValue ==
            request.SaleId.HasValue
        )
        {
            return "Select either a purchase or a sale.";
        }

        if (request.Date == default)
        {
            return "Payment date is required.";
        }

        if (request.Amount <= 0)
        {
            return "Payment amount must be greater than zero.";
        }

        if (request.Amount != Math.Round(request.Amount, 2))
        {
            return "Payment amount must have at most two decimal places.";
        }

        if (!AllowedMethods.Contains(request.Method))
        {
            return "Invalid payment method.";
        }

        return null;
    }

    // Validate outstanding balance

    private async Task<string?> ValidateBalance(
        PaymentRequest request,
        int excludedPaymentId = 0
    )
    {
        decimal total;

        decimal paid;

        DateOnly transactionDate;

        var payments = _context.Payments
            .Where(p => p.Id != excludedPaymentId);

        if (request.PurchaseId.HasValue)
        {
            var purchase = await _context.Purchases
                .FindAsync(request.PurchaseId.Value);

            if (purchase == null)
            {
                return "Purchase record not found.";
            }

            total = purchase.Total;

            transactionDate = purchase.Date;

            paid = await payments
                .Where(p =>
                    p.PurchaseId == request.PurchaseId
                )
                .SumAsync(p => (decimal?)p.Amount) ?? 0m;
        }
        else
        {
            var sale = await _context.Sales
                .FindAsync(request.SaleId!.Value);

            if (sale == null)
            {
                return "Sales record not found.";
            }

            total = sale.Total;

            transactionDate = sale.Date;

            paid = await payments
                .Where(p =>
                    p.SaleId == request.SaleId
                )
                .SumAsync(p => (decimal?)p.Amount) ?? 0m;
        }

        if (request.Date < transactionDate)
        {
            return "Payment date cannot be before the transaction date.";
        }

        var balance = total - paid;

        if (request.Amount > balance)
        {
            return $"Payment exceeds outstanding balance. Remaining balance: {balance:F2}.";
        }

        return null;
    }

    // Protect against simultaneous overpayments

    private async Task<IActionResult> RunPaymentTransaction(
        Func<Task<IActionResult>> operation
    )
    {
        try
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable
                );

            var result = await operation();

            await transaction.CommitAsync();

            return result;
        }
        catch (PostgresException ex)
            when (ex.SqlState == "40001"
                  || ex.SqlState == "40P01")
        {
            return Conflict(new
            {
                message = "Payment balance has changed. Please refresh and try again."
            });
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to save payment record."
            });
        }
    }

    // GET: api/Payments

    [HttpGet]
    public async Task<IActionResult> GetPayments()
    {
        var payments = await ProjectPayments(
            _context.Payments
                .AsNoTracking()
                .OrderByDescending(p => p.Date)
                .ThenByDescending(p => p.Id)
        ).ToListAsync();

        return Ok(payments);
    }

    // GET: api/Payments/1

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetPayment(int id)
    {
        var payment = await ProjectPayments(
            _context.Payments
                .AsNoTracking()
                .Where(p => p.Id == id)
        ).FirstOrDefaultAsync();

        if (payment == null)
        {
            return NotFound(new
            {
                message = "Payment record not found."
            });
        }

        return Ok(payment);
    }

    // GET: api/Payments/overview

    [HttpGet("overview")]
    public async Task<IActionResult> GetOverview()
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.RepeatableRead
            );

        var purchases = await _context.Purchases
            .AsNoTracking()
            .OrderByDescending(p => p.Date)
            .Select(p => new
            {
                p.Id,
                PartyName = p.Supplier.Name,
                p.Date,
                p.Total,

                Paid = _context.Payments
                    .Where(payment =>
                        payment.PurchaseId == p.Id
                    )
                    .Sum(payment =>
                        (decimal?)payment.Amount
                    ) ?? 0m
            })
            .ToListAsync();

        var sales = await _context.Sales
            .AsNoTracking()
            .OrderByDescending(s => s.Date)
            .Select(s => new
            {
                s.Id,
                PartyName = s.Customer.Name,
                s.Date,
                s.Total,

                Paid = _context.Payments
                    .Where(payment =>
                        payment.SaleId == s.Id
                    )
                    .Sum(payment =>
                        (decimal?)payment.Amount
                    ) ?? 0m
            })
            .ToListAsync();

        var purchaseBalances = purchases
            .Select(p => new PaymentBalanceResponse(
                p.Id,
                p.PartyName,
                p.Date,
                p.Total,
                p.Paid,
                p.Total - p.Paid
            ))
            .ToList();

        var saleBalances = sales
            .Select(s => new PaymentBalanceResponse(
                s.Id,
                s.PartyName,
                s.Date,
                s.Total,
                s.Paid,
                s.Total - s.Paid
            ))
            .ToList();

        var payments = await ProjectPayments(
            _context.Payments
                .AsNoTracking()
                .OrderByDescending(p => p.Date)
                .ThenByDescending(p => p.Id)
        ).ToListAsync();

        var totalPaid = purchaseBalances
            .Sum(p => p.Paid);

        var totalReceived = saleBalances
            .Sum(s => s.Paid);

        var totalPayable = purchaseBalances
            .Sum(p => p.Balance);

        var totalReceivable = saleBalances
            .Sum(s => s.Balance);

        await transaction.CommitAsync();

        return Ok(new
        {
            totalPaid,

            totalReceived,

            totalPayable,

            totalReceivable,

            purchaseBalances,

            saleBalances,

            payments
        });
    }

    // POST: api/Payments

    [HttpPost]
    public async Task<IActionResult> AddPayment(
        PaymentRequest request
    )
    {
        var validationError = ValidateRequest(request);

        if (validationError != null)
        {
            return BadRequest(new
            {
                message = validationError
            });
        }

        return await RunPaymentTransaction(async () =>
        {
            var balanceError = await ValidateBalance(
                request
            );

            if (balanceError != null)
            {
                return BadRequest(new
                {
                    message = balanceError
                });
            }

            var payment = new Payment
            {
                PurchaseId = request.PurchaseId,

                SaleId = request.SaleId,

                Date = request.Date,

                Amount = request.Amount,

                Method = request.Method
            };

            _context.Payments.Add(payment);

            await _context.SaveChangesAsync();

            var response = await ProjectPayments(
                _context.Payments
                    .AsNoTracking()
                    .Where(p => p.Id == payment.Id)
            ).SingleAsync();

            return CreatedAtAction(
                nameof(GetPayment),

                new { id = payment.Id },

                response
            );
        });
    }

    // PUT: api/Payments/1

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdatePayment(
        int id,
        PaymentRequest request
    )
    {
        var validationError = ValidateRequest(request);

        if (validationError != null)
        {
            return BadRequest(new
            {
                message = validationError
            });
        }

        return await RunPaymentTransaction(async () =>
        {
            var payment = await _context.Payments
                .FindAsync(id);

            if (payment == null)
            {
                return NotFound(new
                {
                    message = "Payment record not found."
                });
            }

            var balanceError = await ValidateBalance(
                request,
                id
            );

            if (balanceError != null)
            {
                return BadRequest(new
                {
                    message = balanceError
                });
            }

            payment.PurchaseId = request.PurchaseId;

            payment.SaleId = request.SaleId;

            payment.Date = request.Date;

            payment.Amount = request.Amount;

            payment.Method = request.Method;

            await _context.SaveChangesAsync();

            var response = await ProjectPayments(
                _context.Payments
                    .AsNoTracking()
                    .Where(p => p.Id == id)
            ).SingleAsync();

            return Ok(response);
        });
    }

    // DELETE: api/Payments/1

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeletePayment(int id)
    {
        return await RunPaymentTransaction(async () =>
        {
            var payment = await _context.Payments
                .FindAsync(id);

            if (payment == null)
            {
                return NotFound(new
                {
                    message = "Payment record not found."
                });
            }

            _context.Payments.Remove(payment);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Payment deleted successfully."
            });
        });
    }
}