using System.Data;
using System.Text;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using CottonIndustry.Models;

namespace CottonIndustry.Data;

public static class AdminSeeder
{
    public static async Task SeedAsync(
        IServiceProvider services
    )
    {
        using var scope = services.CreateScope();

        var context = scope.ServiceProvider
            .GetRequiredService<ApplicationDbContext>();

        var passwordHasher = scope.ServiceProvider
            .GetRequiredService<IPasswordHasher<AppUser>>();

        if (await context.Users.AnyAsync())
        {
            Console.WriteLine(
                "User accounts already exist. Administrator setup skipped."
            );

            return;
        }

        if (Console.IsInputRedirected)
        {
            throw new InvalidOperationException(
                "Run administrator setup in an interactive terminal."
            );
        }

        Console.Write("Enter administrator email: ");

        var email = Console.ReadLine()?
            .Trim()
            .ToLowerInvariant() ?? "";

        if (
            string.IsNullOrWhiteSpace(email) ||
            email.Length > 254 ||
            !new EmailAddressAttribute().IsValid(email)
        )
        {
            Console.WriteLine("Invalid email address.");

            return;
        }

        Console.Write("Enter administrator password: ");

        var password = ReadPassword();

        if (password.Length < 12 || password.Length > 128)
        {
            Console.WriteLine(
                "Password must contain between 12 and 128 characters."
            );

            return;
        }

        Console.Write("Confirm administrator password: ");

        var confirmPassword = ReadPassword();

        if (password != confirmPassword)
        {
            Console.WriteLine(
                "Passwords do not match."
            );

            return;
        }

        await using var transaction =
            await context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable
            );

        if (await context.Users.AnyAsync())
        {
            Console.WriteLine(
                "User accounts already exist."
            );

            return;
        }

        var user = new AppUser
        {
            Name = "Administrator",

            Email = email,

            Role = "Admin",

            IsActive = true
        };

        user.PasswordHash = passwordHasher.HashPassword(
            user,
            password
        );

        context.Users.Add(user);

        await context.SaveChangesAsync();

        await transaction.CommitAsync();

        Console.WriteLine(
            "Administrator account created successfully."
        );
    }

    // Read password without displaying it

    private static string ReadPassword()
    {
        var password = new StringBuilder();

        while (true)
        {
            var key = Console.ReadKey(intercept: true);

            if (key.Key == ConsoleKey.Enter)
            {
                Console.WriteLine();

                break;
            }

            if (key.Key == ConsoleKey.Backspace)
            {
                if (password.Length > 0)
                {
                    password.Length--;
                }

                continue;
            }

            if (!char.IsControl(key.KeyChar))
            {
                password.Append(key.KeyChar);
            }
        }

        return password.ToString();
    }
}