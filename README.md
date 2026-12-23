# Cotton Industry Management System

A full-stack web application designed to manage
cotton industry operations.

## Technologies Used

- React.js
- Vite
- JavaScript
- HTML and CSS
- ASP.NET Core Web API
- C#
- Entity Framework Core
- PostgreSQL
- JWT Authentication
- Swagger
- Git

## Project Modules

1. Login and Authentication
2. Dashboard
3. Supplier Management
4. Purchase Management
5. Product Management
6. Inventory Management
7. Production Management
8. Quality Control
9. Customer Management
10. Sales Management
11. Payment Management
12. Employee Management
13. Reports
14. User Management

## User Roles

### Administrator

- Manage all application modules.
- Manage user accounts.
- Approve or reject production quality.
- Manage payments and reports.
- Delete eligible records.

### Staff

- Manage permitted operational records.
- View inventory and quality information.
- Add and edit eligible operational records.
- Restricted access to administrative functions.

## Backend

Open the backend folder and run:

dotnet restore

dotnet ef database update

dotnet run --launch-profile http

Configure the existing database connection string
and JWT settings using .NET User Secrets before
starting the backend.

## Frontend

Open the frontend folder and run:

npm install

npm run dev

## Local URLs

Frontend: http://localhost:5173

Swagger: http://localhost:5080/swagger/index.html

## Project Objective

To simplify cotton industry operations through
a centralized management system that maintains
purchase, inventory, production, quality, sales
and payment records.

## Developed By

Aditi Bhalme

## Project Status

Local development and demonstration.
Production deployment requires additional
security configuration and a supported runtime.