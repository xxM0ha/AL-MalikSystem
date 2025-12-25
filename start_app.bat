@echo off
chcp 65001 > nul
echo ========================================
echo   تشغيل نظام إدارة مجزرة الدجاج
echo ========================================
echo.

echo بدء تشغيل Backend...
start "Backend Server" cmd /k "cd /d %~dp0backend && venv\Scripts\activate.bat && venv\Scripts\python.exe manage.py runserver"

echo.
echo انتظار 5 ثواني لبدء Backend...
timeout /t 5 /nobreak >nul

echo.
echo بدء تشغيل Frontend...
start "Frontend Server" cmd /k "cd /d %~dp0frontend && set PATH=%PATH%;C:\Program Files\nodejs && npm start"

echo.
echo ========================================
echo   تم تشغيل النظام بنجاح!
echo ========================================
echo.
echo الروابط المتاحة:
echo - التطبيق الرئيسي: http://localhost:3000
echo - لوحة الإدارة: http://localhost:8000/admin
echo - API Backend: http://localhost:8000/api
echo.
echo لإيقاف النظام، أغلق نوافذ Terminal المفتوحة
echo.
pause
