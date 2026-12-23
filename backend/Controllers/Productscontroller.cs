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
public class ProductsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public ProductsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/Products
    [HttpGet]
    public async Task<IActionResult> GetProducts()
    {
        var products = await _context.Products
            .AsNoTracking()
            .OrderBy(p => p.Name)
            .ToListAsync();

        return Ok(products);
    }

    // GET: api/Products/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetProduct(int id)
    {
        var product = await _context.Products
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id);

        if (product == null)
        {
            return NotFound(new
            {
                message = "Product not found."
            });
        }

        return Ok(product);
    }

    // POST: api/Products
    [HttpPost]
    public async Task<IActionResult> AddProduct(
        ProductRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new
            {
                message = "Product name is required."
            });
        }

        var name = request.Name.Trim();

        if (name.Length > 120)
        {
            return BadRequest(new
            {
                message =
                    "Product name cannot exceed 120 characters."
            });
        }

        var normalizedName = name.ToLowerInvariant();

        // Check for an existing product.

        var productExists = await _context.Products
            .AnyAsync(p =>
                p.Name.ToLower() == normalizedName
            );

        if (productExists)
        {
            return Conflict(new
            {
                message = "A product with this name already exists."
            });
        }

        var product = new Product
        {
            Name = name
        };

        _context.Products.Add(product);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message =
                    "Unable to add product. The product may already exist."
            });
        }

        return CreatedAtAction(
            nameof(GetProduct),
            new { id = product.Id },
            product
        );
    }

    // PUT: api/Products/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateProduct(
        int id,
        ProductRequest request)
    {
        var product = await _context.Products
            .FindAsync(id);

        if (product == null)
        {
            return NotFound(new
            {
                message = "Product not found."
            });
        }

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new
            {
                message = "Product name is required."
            });
        }

        var name = request.Name.Trim();

        if (name.Length > 120)
        {
            return BadRequest(new
            {
                message =
                    "Product name cannot exceed 120 characters."
            });
        }

        var normalizedName = name.ToLowerInvariant();

        // Check duplicate product names.

        var productExists = await _context.Products
            .AnyAsync(p =>
                p.Id != id &&
                p.Name.ToLower() == normalizedName
            );

        if (productExists)
        {
            return Conflict(new
            {
                message = "A product with this name already exists."
            });
        }

        product.Name = name;

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to update product."
            });
        }

        return Ok(new
        {
            message = "Product updated successfully.",
            product
        });
    }

    // DELETE: api/Products/1
    // Only Admin can delete products.

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteProduct(int id)
    {
        var product = await _context.Products
            .FindAsync(id);

        if (product == null)
        {
            return NotFound(new
            {
                message = "Product not found."
            });
        }

        // Check linked production records.

        var hasProductions = await _context.Productions
            .AnyAsync(p => p.ProductId == id);

        if (hasProductions)
        {
            return Conflict(new
            {
                message =
                    "This product cannot be deleted because production records are linked to it."
            });
        }

        // Check linked sales records.

        var hasSales = await _context.Sales
            .AnyAsync(s => s.ProductId == id);

        if (hasSales)
        {
            return Conflict(new
            {
                message =
                    "This product cannot be deleted because sales records are linked to it."
            });
        }

        _context.Products.Remove(product);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message =
                    "Unable to delete product because related records may exist."
            });
        }

        return Ok(new
        {
            message = "Product deleted successfully."
        });
    }
}