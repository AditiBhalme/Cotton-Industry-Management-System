using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CottonIndustry.Data;
using CottonIndustry.Models;
using CottonIndustry.DTOs;

namespace CottonIndustry.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EmployeesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public EmployeesController(
        ApplicationDbContext context
    )
    {
        _context = context;
    }

    // Validate employee information

    private static string? ValidateEmployee(
        EmployeeRequest request
    )
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return "Employee name is required.";
        }

        if (string.IsNullOrWhiteSpace(request.Department))
        {
            return "Department is required.";
        }

        if (string.IsNullOrWhiteSpace(request.Designation))
        {
            return "Designation is required.";
        }

        return null;
    }

    // GET: api/Employees

    [HttpGet]
    public async Task<IActionResult> GetEmployees()
    {
        var employees = await _context.Employees
            .AsNoTracking()
            .OrderBy(e => e.Name)
            .ThenBy(e => e.Id)
            .ToListAsync();

        return Ok(employees);
    }

    // GET: api/Employees/1

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetEmployee(int id)
    {
        var employee = await _context.Employees
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == id);

        if (employee == null)
        {
            return NotFound(new
            {
                message = "Employee not found."
            });
        }

        return Ok(employee);
    }

    // POST: api/Employees

    [HttpPost]
    public async Task<IActionResult> AddEmployee(
        EmployeeRequest request
    )
    {
        var validationError = ValidateEmployee(request);

        if (validationError != null)
        {
            return BadRequest(new
            {
                message = validationError
            });
        }

        var employee = new Employee
        {
            Name = request.Name.Trim(),

            Phone = request.Phone?.Trim()
                ?? string.Empty,

            Department = request.Department.Trim(),

            Designation = request.Designation.Trim()
        };

        try
        {
            _context.Employees.Add(employee);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetEmployee),

                new { id = employee.Id },

                employee
            );
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to save employee."
            });
        }
    }

    // PUT: api/Employees/1

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateEmployee(
        int id,
        EmployeeRequest request
    )
    {
        var validationError = ValidateEmployee(request);

        if (validationError != null)
        {
            return BadRequest(new
            {
                message = validationError
            });
        }

        var employee = await _context.Employees
            .FindAsync(id);

        if (employee == null)
        {
            return NotFound(new
            {
                message = "Employee not found."
            });
        }

        employee.Name = request.Name.Trim();

        employee.Phone = request.Phone?.Trim()
            ?? string.Empty;

        employee.Department = request.Department.Trim();

        employee.Designation = request.Designation.Trim();

        try
        {
            await _context.SaveChangesAsync();

            return Ok(employee);
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to update employee."
            });
        }
    }

    // DELETE: api/Employees/1

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteEmployee(
        int id
    )
    {
        var employee = await _context.Employees
            .FindAsync(id);

        if (employee == null)
        {
            return NotFound(new
            {
                message = "Employee not found."
            });
        }

        try
        {
            _context.Employees.Remove(employee);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Employee deleted successfully."
            });
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to delete employee because it may be linked to another record."
            });
        }
    }
}