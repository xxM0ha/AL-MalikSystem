@echo off
chcp 65001 > nul
echo ========================================
echo   Starting Poultry Slaughterhouse System
echo ========================================
echo.

echo Checking environment...
python --version
if errorlevel 1 (
    echo ERROR: Python not found!
    pause
    exit /b 1
)

node --version
if errorlevel 1 (
    echo ERROR: Node.js not found!
    pause
    exit /b 1
)

npm --version
if errorlevel 1 (
    echo ERROR: npm not found!
    pause
    exit /b 1
)

echo Environment check passed!
echo.

echo Starting Backend...
cd backend
call venv\Scripts\activate.bat
python manage.py runserver
if errorlevel 1 (
    echo ERROR: Backend failed to start!
    pause
    exit /b 1
)

echo Backend started successfully!
echo.

echo Starting Frontend...
cd ..\frontend
npm start
if errorlevel 1 (
    echo ERROR: Frontend failed to start!
    pause
    exit /b 1
)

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
echo Press any key to exit...
pause



