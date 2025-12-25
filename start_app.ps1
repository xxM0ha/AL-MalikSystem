# Poultry Slaughterhouse Management System - Startup Script

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Starting Poultry Slaughterhouse System" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Function to check if a command exists
function Test-Command($cmdname) {
    return [bool](Get-Command -Name $cmdname -ErrorAction SilentlyContinue)
}

# Function to check if a port is in use
function Test-Port($port) {
    $connection = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    return $connection -ne $null
}

# Check and setup environment
Write-Host "Checking environment..." -ForegroundColor Yellow

# Check Python
if (Test-Command "py") {
    Write-Host "Python available" -ForegroundColor Green
    $pythonCmd = "py"
} elseif (Test-Command "python") {
    Write-Host "Python available" -ForegroundColor Green
    $pythonCmd = "python"
} else {
    Write-Host "Python not found. Please install Python 3.8+" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Check Node.js
if (Test-Command "node") {
    Write-Host "Node.js available" -ForegroundColor Green
} else {
    # Try to add Node.js to PATH
    $nodePath = "C:\Program Files\nodejs"
    if (Test-Path $nodePath) {
        $env:PATH += ";$nodePath"
        Write-Host "Added Node.js to PATH" -ForegroundColor Green
    } else {
        Write-Host "Node.js not found. Please install Node.js" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
}

# Check npm
if (Test-Command "npm") {
    Write-Host "npm available" -ForegroundColor Green
} else {
    Write-Host "npm not found" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""

# Check if ports are available
Write-Host "Checking ports..." -ForegroundColor Yellow

if (Test-Port 8000) {
    Write-Host "Port 8000 is busy. Stopping existing service..." -ForegroundColor Yellow
    Get-Process -Name "python*" -ErrorAction SilentlyContinue | Stop-Process -Force
    Start-Sleep -Seconds 2
}

if (Test-Port 3000) {
    Write-Host "Port 3000 is busy. Stopping existing service..." -ForegroundColor Yellow
    Get-Process -Name "node*" -ErrorAction SilentlyContinue | Stop-Process -Force
    Start-Sleep -Seconds 2
}

Write-Host ""

# Setup Backend
Write-Host "Setting up Backend..." -ForegroundColor Blue

# Change to backend directory
Set-Location "backend"

# Check if virtual environment exists
if (-not (Test-Path "venv")) {
    Write-Host "Creating virtual environment..." -ForegroundColor Yellow
    & $pythonCmd -m venv venv
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to create virtual environment" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
}

# Activate virtual environment
Write-Host "Activating virtual environment..." -ForegroundColor Yellow
& "venv\Scripts\Activate.ps1"

# Install requirements if needed
if (-not (Test-Path "venv\Lib\site-packages\django")) {
    Write-Host "Installing Python requirements..." -ForegroundColor Yellow
    & $pythonCmd -m pip install Django==4.2.7 djangorestframework==3.14.0 django-cors-headers==4.3.1 psycopg2-binary Pillow
}

# Run migrations
Write-Host "Running migrations..." -ForegroundColor Yellow
& $pythonCmd manage.py migrate --noinput

# Start backend server
Write-Host "Starting Backend server..." -ForegroundColor Green
$backendCommand = "cd '$PWD'; .\venv\Scripts\Activate.ps1; $pythonCmd manage.py runserver"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendCommand -WindowStyle Normal

# Wait for backend to start
Write-Host "Waiting for Backend to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 8

# Setup Frontend
Write-Host ""
Write-Host "Setting up Frontend..." -ForegroundColor Blue

# Change to frontend directory
Set-Location "..\frontend"

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Host "Installing Node.js dependencies..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to install Node.js dependencies" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
}

# Create .env file if it doesn't exist
if (-not (Test-Path ".env")) {
    Write-Host "Creating environment file..." -ForegroundColor Yellow
    "REACT_APP_API_URL=http://localhost:8000/api" | Out-File -FilePath ".env" -Encoding UTF8
}

# Start frontend server
Write-Host "Starting Frontend server..." -ForegroundColor Green
$frontendCommand = "cd '$PWD'; npm start"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendCommand -WindowStyle Normal

# Return to root directory
Set-Location ".."

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  System started successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Available URLs:" -ForegroundColor White
Write-Host "  • Main Application: http://localhost:3000" -ForegroundColor Cyan
Write-Host "  • Admin Panel: http://localhost:8000/admin" -ForegroundColor Cyan
Write-Host "  • API Backend: http://localhost:8000/api" -ForegroundColor Cyan
Write-Host ""
Write-Host "Login Credentials:" -ForegroundColor White
Write-Host "  • Username: user" -ForegroundColor Cyan
Write-Host "  • Password: (the password you entered)" -ForegroundColor Cyan
Write-Host ""
Write-Host "To stop the system:" -ForegroundColor White
Write-Host "  • Close the PowerShell windows" -ForegroundColor Yellow
Write-Host "  • Or press Ctrl+C in each window" -ForegroundColor Yellow
Write-Host ""
Write-Host "System is ready to use!" -ForegroundColor Green
Write-Host ""

# Keep the script running
Write-Host "Press Ctrl+C to stop all services..." -ForegroundColor Yellow
try {
    while ($true) {
        Start-Sleep -Seconds 1
    }
} catch {
    Write-Host ""
    Write-Host "Stopping services..." -ForegroundColor Red
    
    # Stop backend processes
    Get-Process -Name "python*" -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like "*python*" } | Stop-Process -Force
    
    # Stop frontend processes
    Get-Process -Name "node*" -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like "*node*" } | Stop-Process -Force
    
    Write-Host "All services stopped" -ForegroundColor Green
}
