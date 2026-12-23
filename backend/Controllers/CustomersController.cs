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
public class CustomersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public CustomersController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/Customers
    [HttpGet]
    public async Task<IActionResult> GetCustomers()
    {
        var customers = await _context.Customers
            .AsNoTracking()
            .OrderByDescending(c => c.Id)
            .ToListAsync();

        return Ok(customers);
    }

    // GET: api/Customers/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetCustomer(int id)
    {
        var customer = await _context.Customers
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id);

        if (customer == null)
        {
            return NotFound(new
            {
                message = "Customer not found."
            });
        }

        return Ok(customer);
    }

    // POST: api/Customers
    [HttpPost]
    public async Task<IActionResult> AddCustomer(
        ContactRequest request)
    {
        // Validate customer name.

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new
            {
                message = "Customer name is required."
            });
        }

        // Create customer record.

        var customer = new Customer
        {
            Name = request.Name.Trim(),

            Phone = request.Phone?.Trim() ?? "",

            Address = request.Address?.Trim() ?? ""
        };

        _context.Customers.Add(customer);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to add customer."
            });
        }

        return CreatedAtAction(
            nameof(GetCustomer),
            new { id = customer.Id },
            customer
        );
    }

    // PUT: api/Customers/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateCustomer(
        int id,
        ContactRequest request)
    {
        // Find existing customer.

        var customer = await _context.Customers
            .FindAsync(id);

        if (customer == null)
        {
            return NotFound(new
            {
                message = "Customer not found."
            });
        }

        // Validate customer name.

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new
            {
                message = "Customer name is required."
            });
        }

        // Update customer details.

        customer.Name = request.Name.Trim();

        customer.Phone =
            request.Phone?.Trim() ?? "";

        customer.Address =
            request.Address?.Trim() ?? "";

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to update customer."
            });
        }

        return Ok(new
        {
            message = "Customer updated successfully.",

            customer
        });
    }

    // DELETE: api/Customers/1
    // Only Admin can delete customer records.

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteCustomer(int id)
    {
        // Find customer record.

        var customer = await _context.Customers
            .FindAsync(id);

        if (customer == null)
        {
            return NotFound(new
            {
                message = "Customer not found."
            });
        }

        // Check whether sales are linked to the customer.

        var hasSales = await _context.Sales
            .AnyAsync(s => s.CustomerId == id);

        if (hasSales)
        {
            return Conflict(new
            {
                message =
                    "This customer cannot be deleted because sales records are linked to it."
            });
        }

        // Delete customer.

        _context.Customers.Remove(customer);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message =
                    "Unable to delete customer because related records may exist."
            });
        }

        return Ok(new
        {
            message = "Customer deleted successfully."
        });
    }
}