# Step 1: Build the application using .NET 8
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build

WORKDIR /src

# Copy project file
COPY CottonIndustry.csproj ./

# Restore dependencies
RUN dotnet restore CottonIndustry.csproj

# Copy backend source code
COPY . .

# Publish application
RUN dotnet publish CottonIndustry.csproj \
    -c Release \
    -o /app/publish \
    --no-restore \
    /p:UseAppHost=false

# Step 2: Run application using ASP.NET Core 8
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final

WORKDIR /app

# Copy published application
COPY --from=build /app/publish .

# Configure Render port
ENV ASPNETCORE_URLS=http://0.0.0.0:10000
ENV ASPNETCORE_ENVIRONMENT=Production

EXPOSE 10000

USER app

# Start application
ENTRYPOINT ["dotnet", "CottonIndustry.dll"]