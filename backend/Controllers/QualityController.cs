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
public class QualityController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public QualityController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/Quality
    [HttpGet]
    public async Task<IActionResult> GetQualityRecords()
    {
        var records = await _context.Productions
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

                p.Status,

                Inspection = p.Inspection == null
                    ? null
                    : new
                    {
                        p.Inspection.Id,

                        p.Inspection.Date,

                        p.Inspection.MoisturePercent,

                        p.Inspection.Notes
                    }
            })
            .ToListAsync();

        return Ok(records);
    }

    // GET: api/Quality/1
    [HttpGet("{productionId:int}")]
    public async Task<IActionResult> GetQualityRecord(
        int productionId)
    {
        var record = await _context.Productions
            .AsNoTracking()
            .Where(p => p.Id == productionId)
            .Select(p => new
            {
                p.Id,

                p.ProductId,

                ProductName = p.Product!.Name,

                p.Date,

                p.InputKg,

                p.OutputKg,

                p.WasteKg,

                p.Status,

                Inspection = p.Inspection == null
                    ? null
                    : new
                    {
                        p.Inspection.Id,

                        p.Inspection.Date,

                        p.Inspection.MoisturePercent,

                        p.Inspection.Notes
                    }
            })
            .FirstOrDefaultAsync();

        if (record == null)
        {
            return NotFound(new
            {
                message = "Production record not found."
            });
        }

        return Ok(record);
    }

    // POST: api/Quality/1/inspect
    // Only Admin can approve or reject production.

    [HttpPost("{productionId:int}/inspect")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> InspectProduction(
        int productionId,
        QualityInspectionRequest request)
    {
        return await RunStockTransaction(async () =>
        {
            // Find production record.

            var production = await _context.Productions
                .Include(p => p.Product)
                .Include(p => p.Inspection)
                .FirstOrDefaultAsync(
                    p => p.Id == productionId
                );

            if (production == null)
            {
                return NotFound(new
                {
                    message = "Production record not found."
                });
            }

            // Only pending production can be inspected.

            if (production.Status != "Pending")
            {
                return Conflict(new
                {
                    message =
                        "This production has already been inspected."
                });
            }

            // Prevent duplicate quality inspection.

            if (production.Inspection != null)
            {
                return Conflict(new
                {
                    message =
                        "Quality inspection already exists for this production."
                });
            }

            // Validate inspection date.

            if (request.Date == default)
            {
                return BadRequest(new
                {
                    message = "Inspection date is required."
                });
            }

            if (request.Date < production.Date)
            {
                return BadRequest(new
                {
                    message =
                        "Inspection date cannot be before the production date."
                });
            }

            // Validate inspection status.

            if (request.Status != "Approved" &&
                request.Status != "Rejected")
            {
                return BadRequest(new
                {
                    message =
                        "Inspection status must be Approved or Rejected."
                });
            }

            // Validate moisture percentage.

            if (request.MoisturePercent is not decimal moisture)
            {
                return BadRequest(new
                {
                    message = "Moisture percentage is required."
                });
            }

            if (moisture < 0 || moisture > 100)
            {
                return BadRequest(new
                {
                    message =
                        "Moisture percentage must be between 0 and 100."
                });
            }

            if (Math.Round(moisture, 2) != moisture)
            {
                return BadRequest(new
                {
                    message =
                        "Moisture percentage can have a maximum of two decimal places."
                });
            }

            // Validate inspection notes.

            var notes = request.Notes?.Trim() ?? "";

            if (notes.Length > 500)
            {
                return BadRequest(new
                {
                    message =
                        "Inspection notes cannot exceed 500 characters."
                });
            }

            // Rejected production requires a reason.

            if (request.Status == "Rejected" &&
                string.IsNullOrWhiteSpace(notes))
            {
                return BadRequest(new
                {
                    message =
                        "Please provide a reason for rejecting the production."
                });
            }

            // Create quality inspection record.

            var inspection = new QualityInspection
            {
                ProductionId = productionId,

                Date = request.Date,

                MoisturePercent = moisture,

                Notes = notes
            };

            _context.QualityInspections.Add(inspection);

            // Update production status.

            production.Status = request.Status;

            // Save inspection and status together.

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetQualityRecord),

                new { productionId = production.Id },

                new
                {
                    production.Id,

                    production.ProductId,

                    ProductName = production.Product!.Name,

                    production.Date,

                    production.InputKg,

                    production.OutputKg,

                    production.WasteKg,

                    production.Status,

                    Inspection = new
                    {
                        inspection.Id,

                        inspection.Date,

                        inspection.MoisturePercent,

                        inspection.Notes
                    }
                }
            );
        });
    }

    // Execute quality inspection inside a transaction.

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
                    "Another transaction modified the production record. Please try again."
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
                    "Another transaction modified the production record. Please try again."
            });
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message =
                    "Unable to save quality inspection. The record may already have been inspected."
            });
        }
    }
}