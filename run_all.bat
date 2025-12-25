@echo off
chcp 65001 > nul
echo ========================================
echo   تشغيل نظام إدارة مجزرة الدجاج بالكامل
echo ========================================

echo.
echo التحقق من المتطلبات...

REM Check if backend is ready
if not exist "backend\venv\Scripts\activate.bat" (
    echo ❌ خطأ: Backend غير مهيأ
    echo يرجى تشغيل setup.bat أولاً
    pause
    exit /b 1
)

REM Check if frontend is ready
if not exist "frontend\node_modules" (
    echo ❌ خطأ: Frontend غير مهيأ
    echo يرجى تشغيل setup.bat أولاً
    pause
    exit /b 1
)

echo ✅ جميع المتطلبات جاهزة
echo.

echo 1. تشغيل Backend...
start "Backend - نظام إدارة مجزرة الدجاج" cmd /k "cd /d %CD%\backend && venv\Scripts\activate && python manage.py runserver"

echo.
echo 2. انتظار 5 ثواني لبدء Backend...
timeout /t 5 /nobreak > nul

echo.
echo 3. تشغيل Frontend...
start "Frontend - نظام إدارة مجزرة الدجاج" cmd /k "cd /d %CD%\frontend && npm start"

echo.
echo ========================================
echo   تم تشغيل النظام بنجاح! ✅
echo ========================================
echo.
echo الروابط:
echo - Backend: http://localhost:8000
echo - Frontend: http://localhost:3000
echo.
echo ملاحظات:
echo - تأكد من إنشاء مستخدم مدير في Backend
echo - استخدم python manage.py createsuperuser
echo - أغلق النوافذ بالضغط على X أو Ctrl+C
echo.
echo ========================================
pause
