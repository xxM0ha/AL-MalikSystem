@echo off
chcp 65001 > nul
echo ========================================
echo   تشغيل Frontend - نظام إدارة مجزرة الدجاج
echo ========================================

cd frontend

REM Check if node_modules exists
if not exist "node_modules" (
    echo ❌ خطأ: التبعيات غير مثبتة
    echo يرجى تشغيل setup.bat أولاً
    pause
    exit /b 1
)

REM Check if .env file exists
if not exist ".env" (
    echo ⚠️  تحذير: ملف البيئة غير موجود
    echo إنشاء ملف البيئة...
    echo REACT_APP_API_URL=http://localhost:8000/api > .env
)

echo.
echo تشغيل التطبيق...
echo Frontend سيعمل على: http://localhost:3000
echo.
echo للخروج، اضغط Ctrl+C
echo.

npm start
