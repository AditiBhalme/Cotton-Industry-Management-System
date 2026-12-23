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
public class SuppliersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public SuppliersController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/Suppliers
    [HttpGet]
    public async Task<IActionResult> GetSuppliers()
    {
        var suppliers = await _context.Suppliers
            .AsNoTracking()
            .OrderByDescending(s => s.Id)
            .ToListAsync();

        return Ok(suppliers);
    }

    // GET: api/Suppliers/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetSupplier(int id)
    {
        var supplier = await _context.Suppliers
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == id);

        if (supplier == null)
        {
            return NotFound(new
            {
                message = "Supplier not found."
            });
        }

        return Ok(supplier);
    }

    // POST: api/Suppliers
    [HttpPost]
    public async Task<IActionResult> AddSupplier(
        ContactRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new
            {
                message = "Supplier name is required."
            });
        }

        var supplier = new Supplier
        {
            Name = request.Name.Trim(),
            Phone = request.Phone?.Trim() ?? "",
            Address = request.Address?.Trim() ?? ""
        };

        _context.Suppliers.Add(supplier);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to add supplier."
            });
        }

        return CreatedAtAction(
            nameof(GetSupplier),
            new { id = supplier.Id },
            supplier
        );
    }

    // PUT: api/Suppliers/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateSupplier(
        int id,
        ContactRequest request)
    {
        var supplier = await _context.Suppliers
            .FindAsync(id);

        if (supplier == null)
        {
            return NotFound(new
            {
                message = "Supplier not found."
            });
        }

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new
            {
                message = "Supplier name is required."
            });
        }

        supplier.Name = request.Name.Trim();

        supplier.Phone =
            request.Phone?.Trim() ?? "";

        supplier.Address =
            request.Address?.Trim() ?? "";

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to update supplier."
            });
        }

        return Ok(new
        {
            message = "Supplier updated successfully.",
            supplier
        });
    }

    // DELETE: api/Suppliers/1
    // Only Admin can delete suppliers.

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteSupplier(int id)
    {
        var supplier = await _context.Suppliers
            .FindAsync(id);

        if (supplier == null)
        {
            return NotFound(new
            {
                message = "Supplier not found."
            });
        }

        var hasPurchases = await _context.Purchases
            .AnyAsync(p => p.SupplierId == id);

        if (hasPurchases)
        {
            return Conflict(new
            {
                message =
                    "This supplier cannot be deleted because purchase records are linked to it."
            });
        }

        _context.Suppliers.Remove(supplier);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message =
                    "Unable to delete supplier because related records may exist."
            });
        }

        return Ok(new
        {
            message = "Supplier deleted successfully."
        });
    }
}