@echo off
chcp 65001 > nul
echo ========================================
echo   Starting Poultry Slaughterhouse System
echo ========================================
echo.

REM Check if Python is available
python --version >nul 2>&1
if errorlevel 1 (
    echo Python not found. Please install Python 3.8+
    pause
    exit /b 1
) else (
    echo Python available
)

REM Check if Node.js is available
node --version >nul 2>&1
if errorlevel 1 (
    echo Node.js not found. Please install Node.js
    pause
    exit /b 1
) else (
    echo Node.js available
)

REM Check if npm is available
npm --version >nul 2>&1
if errorlevel 1 (
    echo npm not found
    pause
    exit /b 1
) else (
    echo npm available
)

echo.

REM Kill any existing processes on ports 8000 and 3000
echo Checking ports...
netstat -ano | findstr :8000 >nul
if not errorlevel 1 (
    echo Port 8000 is busy. Stopping existing service...
    taskkill /f /im python.exe >nul 2>&1
    timeout /t 2 /nobreak >nul
)

netstat -ano | findstr :3000 >nul
if not errorlevel 1 (
    echo Port 3000 is busy. Stopping existing service...
    taskkill /f /im node.exe >nul 2>&1
    timeout /t 2 /nobreak >nul
)

echo.

REM Setup Backend
echo Setting up Backend...
cd backend

REM Check if virtual environment exists
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
    if errorlevel 1 (
        echo Failed to create virtual environment
        pause
        exit /b 1
    )
)

REM Activate virtual environment
echo Activating virtual environment...
call venv\Scripts\activate.bat

REM Install requirements if needed
if not exist "venv\Lib\site-packages\django" (
    echo Installing Python requirements...
    python -m pip install Django==4.2.7 djangorestframework==3.14.0 django-cors-headers==4.3.1 psycopg2-binary Pillow
)

REM Run migrations
echo Running migrations...
python manage.py migrate --noinput

REM Start backend server
echo Starting Backend server...
start "Backend Server" cmd /k "cd /d %~dp0backend && venv\Scripts\activate.bat && python manage.py runserver"

REM Wait for backend to start
echo Waiting for Backend to start...
timeout /t 8 /nobreak >nul

REM Setup Frontend
echo.
echo Setting up Frontend...
cd ..\frontend

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing Node.js dependencies...
    npm install
    if errorlevel 1 (
        echo Failed to install Node.js dependencies
        pause
        exit /b 1
    )
)

REM Create .env file if it doesn't exist
if not exist ".env" (
    echo Creating environment file...
    echo REACT_APP_API_URL=http://localhost:8000/api > .env
)

REM Start frontend server
echo Starting Frontend server...
start "Frontend Server" cmd /k "cd /d %~dp0frontend && npm start"

REM Return to root directory
cd ..

echo.
echo ========================================
echo   System started successfully!
echo ========================================
echo.
echo Available URLs:
echo   • Main Application: http://localhost:3000
echo   • Admin Panel: http://localhost:8000/admin
echo   • API Backend: http://localhost:8000/api
echo.
echo Login Credentials:
echo   • Username: user
echo   • Password: (the password you entered)
echo.
echo To stop the system:
echo   • Close the command windows
echo   • Or press Ctrl+C in each window
echo.
echo System is ready to use!
echo.
pause



