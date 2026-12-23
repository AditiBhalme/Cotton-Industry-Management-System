using System.Data;
using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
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
public class UsersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    private readonly IPasswordHasher<AppUser>
        _passwordHasher;

    public UsersController(
        ApplicationDbContext context,

        IPasswordHasher<AppUser> passwordHasher
    )
    {
        _context = context;

        _passwordHasher = passwordHasher;
    }

    // Convert user to response

    private static UserAccountResponse ToResponse(
        AppUser user
    )
    {
        return new UserAccountResponse(
            user.Id,

            user.Name,

            user.Email,

            user.Role,

            user.IsActive
        );
    }

    // GET: api/Users

    [HttpGet]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _context.Users
            .AsNoTracking()
            .OrderBy(u => u.Name)
            .Select(u => new UserAccountResponse(
                u.Id,

                u.Name,

                u.Email,

                u.Role,

                u.IsActive
            ))
            .ToListAsync();

        return Ok(users);
    }

    // GET: api/Users/1

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetUser(int id)
    {
        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == id);

        if (user == null)
        {
            return NotFound(new
            {
                message = "User account not found."
            });
        }

        return Ok(ToResponse(user));
    }

    // POST: api/Users

    [HttpPost]
    public async Task<IActionResult> CreateUser(
        CreateUserRequest request
    )
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new
            {
                message = "User name is required."
            });
        }

        if (
            request.Role != "Admin" &&
            request.Role != "Staff"
        )
        {
            return BadRequest(new
            {
                message = "Invalid user role."
            });
        }

        var email = request.Email
            .Trim()
            .ToLowerInvariant();

        var emailExists = await _context.Users
            .AnyAsync(u => u.Email == email);

        if (emailExists)
        {
            return Conflict(new
            {
                message = "This email is already registered."
            });
        }

        var user = new AppUser
        {
            Name = request.Name.Trim(),

            Email = email,

            Role = request.Role,

            IsActive = true
        };

        user.PasswordHash =
            _passwordHasher.HashPassword(
                user,
                request.Password
            );

        try
        {
            _context.Users.Add(user);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetUser),

                new { id = user.Id },

                ToResponse(user)
            );
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to create user. The email may already exist."
            });
        }
    }

    // PUT: api/Users/1/status

    [HttpPut("{id:int}/status")]
    public async Task<IActionResult> UpdateUserStatus(
        int id,

        UpdateUserStatusRequest request
    )
    {
        var currentUserId = User.FindFirst(
            JwtRegisteredClaimNames.Sub
        )?.Value;

        if (!int.TryParse(currentUserId, out var adminId))
        {
            return Unauthorized();
        }

        if (request.IsActive == null)
        {
            return BadRequest(new
            {
                message = "Account status is required."
            });
        }

        var newStatus = request.IsActive.Value;

        // Prevent administrator from disabling own account

        if (id == adminId && !newStatus)
        {
            return BadRequest(new
            {
                message = "You cannot deactivate your own account."
            });
        }

        try
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable
                );

            var user = await _context.Users
                .FindAsync(id);

            if (user == null)
            {
                return NotFound(new
                {
                    message = "User account not found."
                });
            }

            // Protect the last active administrator

            if (
                user.Role == "Admin" &&
                user.IsActive &&
                !newStatus
            )
            {
                var otherAdmins = await _context.Users
                    .CountAsync(u =>
                        u.Id != id &&
                        u.Role == "Admin" &&
                        u.IsActive
                    );

                if (otherAdmins == 0)
                {
                    return BadRequest(new
                    {
                        message = "At least one active administrator is required."
                    });
                }
            }

            user.IsActive = newStatus;

            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            return Ok(ToResponse(user));
        }
        catch (PostgresException ex)
            when (
                ex.SqlState == "40001" ||
                ex.SqlState == "40P01"
            )
        {
            return Conflict(new
            {
                message = "Account status has changed. Refresh and try again."
            });
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Unable to update account status."
            });
        }
    }
}
