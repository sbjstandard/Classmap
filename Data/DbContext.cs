using Microsoft.EntityFrameworkCore;
using ClassMap.Models;

public class ClassificationMappingContext : DbContext
{
    public ClassificationMappingContext(DbContextOptions<ClassificationMappingContext> options) : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ClassificationCode>(entity =>
        {
            entity.HasKey(e => e.ClassificationCodeID);
        });

        modelBuilder.Entity<Crosswalk>(entity =>
        {
            entity.HasKey(e => e.CrosswalkID);
        });

        modelBuilder.Entity<Standard>(entity =>
        {
            entity.HasKey(e => e.StandardID);
        });

        modelBuilder.Entity<Item>(entity =>
        {
            entity.HasKey(e => e.ItemID);
        });

        modelBuilder.Entity<ApiKey>(entity =>
        {
            entity.HasKey(e => e.ApiKeyID);
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasMany(e => e.UserTokens)
                  .WithOne(e => e.User)
                  .HasForeignKey(e => e.UserId);
        });

        modelBuilder.Entity<UserToken>(entity =>
        {
            entity.HasKey(e => e.Id);
        });

        modelBuilder.Entity<InviteToken>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Token).IsUnique();
        });
    }

    public DbSet<ClassificationCode> ClassificationCodes { get; set; }
    public DbSet<Crosswalk> Crosswalks { get; set; }
    public DbSet<Standard> Standards { get; set; }
    public DbSet<Item> Items { get; set; }
    public DbSet<ApiKey> ApiKeys { get; set; }
    public DbSet<User> Users { get; set; }
    public DbSet<UserToken> UserTokens { get; set; }
    public DbSet<FailedLoginAttempt> FailedLoginAttempts { get; set; }
    public DbSet<InviteToken> InviteTokens { get; set; }

}
