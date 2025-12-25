@echo off
.
REM Find the application directory
set "APP_PATH=D:\PoultrySlaughterhouseWeb"

if not exist "%APP_PATH%" (
    echo Application not found at: %APP_PATH%
    echo Please make sure the application is installed in the correct location.
    pause
    exit /b 1
)

echo Found application at: %APP_PATH%
echo.

echo بدء تشغيل Backend...
start "Backend Server" cmd /k "cd /d %APP_PATH%\backend && venv\Scripts\activate.bat && venv\Scripts\python.exe manage.py runserver"

echo.
echo انتظار 5 ثواني لبدء Backend...
timeout /t 5 /nobreak >nul

echo.
echo بدء تشغيل Frontend...
start "Frontend Server" cmd /k "cd /d %APP_PATH%\frontend && set PATH=%PATH%;C:\Program Files\nodejs && npm start"

echo