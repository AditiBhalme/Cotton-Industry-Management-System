using Microsoft.EntityFrameworkCore;
using CottonIndustry.Models;

namespace CottonIndustry.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options
    ) : base(options)
    {
    }

    public DbSet<Supplier> Suppliers { get; set; }

    public DbSet<Purchase> Purchases { get; set; }

    public DbSet<Product> Products { get; set; }

    public DbSet<InventorySetting> InventorySettings { get; set; }

    public DbSet<Production> Productions { get; set; }

    public DbSet<QualityInspection> QualityInspections { get; set; }

    public DbSet<Customer> Customers { get; set; }

    public DbSet<Sale> Sales { get; set; }

    public DbSet<Payment> Payments { get; set; }

    public DbSet<Employee> Employees { get; set; }

    public DbSet<AppUser> Users { get; set; }

    protected override void OnModelCreating(
        ModelBuilder modelBuilder
    )
    {
        base.OnModelCreating(modelBuilder);

        // Purchase configuration

        modelBuilder.Entity<Purchase>()
            .HasOne(p => p.Supplier)
            .WithMany()
            .HasForeignKey(p => p.SupplierId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Purchase>()
            .Property(p => p.QuantityKg)
            .HasPrecision(12, 2);

        modelBuilder.Entity<Purchase>()
            .Property(p => p.PricePerKg)
            .HasPrecision(12, 2);

        modelBuilder.Entity<Purchase>()
            .Property(p => p.Total)
            .HasPrecision(18, 2);

        // Product configuration

        modelBuilder.Entity<Product>()
            .HasIndex(p => p.Name)
            .IsUnique();

        // Inventory configuration

        modelBuilder.Entity<InventorySetting>()
            .Property(s => s.ReorderLevelKg)
            .HasPrecision(12, 2);

        modelBuilder.Entity<InventorySetting>()
            .HasData(new InventorySetting
            {
                Id = 1,
                ReorderLevelKg = 100m
            });

        // Production configuration

        modelBuilder.Entity<Production>()
            .HasOne(p => p.Product)
            .WithMany()
            .HasForeignKey(p => p.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Production>()
            .Property(p => p.InputKg)
            .HasPrecision(12, 2);

        modelBuilder.Entity<Production>()
            .Property(p => p.OutputKg)
            .HasPrecision(12, 2);

        modelBuilder.Entity<Production>()
            .Property(p => p.WasteKg)
            .HasPrecision(12, 2);

        // Quality inspection configuration

        modelBuilder.Entity<QualityInspection>()
            .HasOne(i => i.Production)
            .WithOne(p => p.Inspection)
            .HasForeignKey<QualityInspection>(
                i => i.ProductionId
            )
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<QualityInspection>()
            .HasIndex(i => i.ProductionId)
            .IsUnique();

        modelBuilder.Entity<QualityInspection>()
            .Property(i => i.MoisturePercent)
            .HasPrecision(5, 2);

        // Customer configuration

        modelBuilder.Entity<Customer>()
            .HasIndex(c => c.Name);

        // Sales configuration

        modelBuilder.Entity<Sale>()
            .HasOne(s => s.Customer)
            .WithMany()
            .HasForeignKey(s => s.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Sale>()
            .HasOne(s => s.Product)
            .WithMany()
            .HasForeignKey(s => s.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Sale>()
            .Property(s => s.QuantityKg)
            .HasPrecision(12, 2);

        modelBuilder.Entity<Sale>()
            .Property(s => s.PricePerKg)
            .HasPrecision(12, 2);

        modelBuilder.Entity<Sale>()
            .Property(s => s.Total)
            .HasPrecision(18, 2);

        // Payment configuration

        modelBuilder.Entity<Payment>()
            .HasOne(p => p.Purchase)
            .WithMany()
            .HasForeignKey(p => p.PurchaseId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Payment>()
            .HasOne(p => p.Sale)
            .WithMany()
            .HasForeignKey(p => p.SaleId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Payment>()
            .Property(p => p.Amount)
            .HasPrecision(18, 2);

        modelBuilder.Entity<Payment>()
            .ToTable(table =>
            {
                table.HasCheckConstraint(
                    "CK_Payments_ExactlyOneTransaction",

                    "(\"PurchaseId\" IS NOT NULL AND \"SaleId\" IS NULL) OR " +
                    "(\"PurchaseId\" IS NULL AND \"SaleId\" IS NOT NULL)"
                );

                table.HasCheckConstraint(
                    "CK_Payments_PositiveAmount",
                    "\"Amount\" > 0"
                );
            });

        // Employee configuration

        modelBuilder.Entity<Employee>()
            .HasIndex(e => e.Name);

        modelBuilder.Entity<Employee>()
            .HasIndex(e => e.Department);

        // User configuration

        modelBuilder.Entity<AppUser>()
            .HasIndex(u => u.Email)
            .IsUnique();

        modelBuilder.Entity<AppUser>()
            .ToTable(table =>
            {
                table.HasCheckConstraint(
                    "CK_Users_ValidRole",

                    "\"Role\" IN ('Admin', 'Staff')"
                );
            });
    }
}