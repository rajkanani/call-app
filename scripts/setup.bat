@echo off
REM CallApp Setup Script for Windows
REM Run this script to set up the development environment

echo.
echo CallApp Setup Script
echo ========================
echo.

REM Check for Docker
where docker >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Docker is required but not installed.
    echo Please install Docker Desktop from https://www.docker.com/products/docker-desktop
    exit /b 1
)

REM Check if .env exists
if not exist .env (
    echo [INFO] Creating .env file from template...
    copy env.example .env
    echo [OK] .env file created
    echo [WARN] Please update the secrets in .env for production!
) else (
    echo [SKIP] .env file already exists
)

REM Create SSL directory
if not exist nginx\ssl mkdir nginx\ssl

REM Check for SSL certificates
if not exist nginx\ssl\fullchain.pem (
    echo [INFO] SSL certificates not found.
    echo [INFO] For development, you can generate self-signed certificates:
    echo.
    echo   openssl req -x509 -nodes -days 365 -newkey rsa:2048 ^
    echo     -keyout nginx\ssl\privkey.pem ^
    echo     -out nginx\ssl\fullchain.pem ^
    echo     -subj "/CN=localhost"
    echo.
    echo [WARN] Nginx will not work without SSL certificates!
) else (
    echo [SKIP] SSL certificates already exist
)

REM Build containers
echo.
echo [INFO] Building Docker containers...
docker-compose build

echo.
echo ================================================
echo Setup complete!
echo ================================================
echo.
echo To start the application:
echo   docker-compose up -d
echo.
echo Access the application:
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:3000
echo.
echo Default test accounts:
echo   alice@example.com / password123
echo   bob@example.com / password123
echo.

pause

