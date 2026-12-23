using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;
using CottonIndustry.Data;
using CottonIndustry.DTOs;
using CottonIndustry.Models;
using CottonIndustry.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace CottonIndustry.Controllers;

[ApiController]
[Route("api/[controller]")]
[ResponseCache(
    NoStore = true,
    Location = ResponseCacheLocation.None
)]
public class AuthController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    private readonly IPasswordHasher<AppUser> _passwordHasher;

    private readonly JwtTokenService _jwtTokenService;

    // Dummy user used during invalid login attempts.

    private static readonly AppUser DummyUser = new()
    {
        Name = "Dummy User",

        Email = "dummy@example.invalid",

        PasswordHash = "",

        Role = "Staff",

        IsActive = false
    };

    // Create a dummy password hash.

    private static readonly string DummyPasswordHash =
        new PasswordHasher<AppUser>(
            Options.Create(
                new PasswordHasherOptions
                {
                    CompatibilityMode =
                        PasswordHasherCompatibilityMode.IdentityV3,

                    IterationCount = 210000
                }
            )
        ).HashPassword(
            DummyUser,

            Convert.ToBase64String(
                RandomNumberGenerator.GetBytes(32)
            )
        );

    // Constructor.

    public AuthController(
        ApplicationDbContext context,
        IPasswordHasher<AppUser> passwordHasher,
        JwtTokenService jwtTokenService)
    {
        _context = context;

        _passwordHasher = passwordHasher;

        _jwtTokenService = jwtTokenService;
    }

    // POST: api/Auth/login
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<IActionResult> Login(
        LoginRequest request)
    {
        // Normalize user email.

        var email = request.Email
            .Trim()
            .ToLowerInvariant();

        // Find user in the database.

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email == email);

        // Verify the password even when the user
        // does not exist, using a dummy password hash.

        var verificationResult =
            _passwordHasher.VerifyHashedPassword(
                user ?? DummyUser,

                user?.PasswordHash ?? DummyPasswordHash,

                request.Password
            );

        // Check whether user exists.

        if (user == null)
        {
            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        // Check account status.

        if (!user.IsActive)
        {
            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        // Check password verification result.

        if (verificationResult ==
            PasswordVerificationResult.Failed)
        {
            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        // Check valid user role.

        if (user.Role != "Admin" &&
            user.Role != "Staff")
        {
            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        // Upgrade password hash when required.

        if (verificationResult ==
            PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash =
                _passwordHasher.HashPassword(
                    user,

                    request.Password
                );

            await _context.SaveChangesAsync();
        }

        // Generate JWT access token.

        var response = _jwtTokenService.CreateToken(user);

        return Ok(response);
    }

    // GET: api/Auth/me
    // Both Admin and Staff can access their own profile.

    [HttpGet("me")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetCurrentUser()
    {
        // Read user ID from the JWT token.

        var userIdClaim = User
            .FindFirst(JwtRegisteredClaimNames.Sub)
            ?.Value;

        if (!int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new
            {
                message = "Invalid access token."
            });
        }

        // Find the currently logged-in user.

        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u =>
                u.Id == userId &&
                u.IsActive
            );

        if (user == null)
        {
            return Unauthorized(new
            {
                message =
                    "User account is not available."
            });
        }

        // Return user information without password hash.

        var response = new UserResponse(
            user.Id,

            user.Name,

            user.Email,

            user.Role
        );

        return Ok(response);
    }
}