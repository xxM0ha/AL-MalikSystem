@echo off
chcp 65001 > nul
echo ========================================
echo   Starting Poultry Slaughterhouse System
echo ========================================
echo.

echo Checking environment...
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python not found!
    pause
    exit /b 1
) else (
    echo Python: OK
)

node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js not found!
    pause
    exit /b 1
) else (
    echo Node.js: OK
)

npm --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: npm not found!
    pause
    exit /b 1
) else (
    echo npm: OK
)

echo Environment check passed!
echo.

echo Starting Backend in new window...
start "Backend Server" cmd /k "cd /d %~dp0backend && venv\Scripts\activate.bat && python manage.py runserver"

echo Waiting 5 seconds for backend to start...
timeout /t 5 /nobreak >nul

echo Starting Frontend in new window...
start "Frontend Server" cmd /k "cd /d %~dp0frontend && npm start"

echo.
echo ========================================
echo   System started successfully!
echo ========================================
echo.
echo Two new windows have opened:
echo   • Backend Server (Django)
echo   • Frontend Server (React)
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
echo   • Close the two command windows that opened
echo   • Or press Ctrl+C in each window
echo.
echo This window will close in 10 seconds...
timeout /t 10 /nobreak >nul



