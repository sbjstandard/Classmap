using ClassMap;
using ClassMap.Services.AuthService;
using ClassMap.Services.EmailService;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers();
builder.Services.AddOpenApi("v1", options => { options.AddDocumentTransformer<BearerSecuritySchemeTransformer>(); });

builder.Services.AddDbContext<ClassificationMappingContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration.GetSection("AppSettings:Token").Value)),
            ValidateIssuer = false,
            ValidateAudience = false
        };
    });

builder.Services.AddHttpContextAccessor();

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<ClassMap.Services.DataValidationService>();
builder.Services.AddScoped<ClassMap.Services.CodeMatchingService>();
builder.Services.AddScoped<ClassMap.Services.ImportExportService>();
builder.Services.AddScoped<ClassMap.Services.IfcEnrichmentService>();
builder.Services.AddScoped<ClassMap.Services.UserAdminService.IUserAdminService, ClassMap.Services.UserAdminService.UserAdminService>();
builder.Services.AddScoped<IEmailService, EmailService>();

var app = builder.Build();

// Rewrite root URL to serve landing.html instead of index.html
app.Use(async (context, next) =>
{
    if (context.Request.Path == "/")
    {
        context.Request.Path = "/landing.html";
    }
    await next();
});
app.UseStaticFiles();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.MapScalarApiReference();
}

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Serve the app at /app for authenticated users
app.MapGet("/app", () => Results.File(
    Path.Combine(app.Environment.WebRootPath, "index.html"),
    "text/html"));

await app.RunAsync();
