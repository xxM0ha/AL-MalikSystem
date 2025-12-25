@echo off
chcp 65001 > nul
echo ========================================
echo   تشغيل Backend - نظام إدارة مجزرة الدجاج
echo ========================================

cd backend

REM Check if virtual environment exists
if not exist "venv\Scripts\activate.bat" (
    echo ❌ خطأ: البيئة الافتراضية غير موجودة
    echo يرجى تشغيل setup.bat أولاً
    pause
    exit /b 1
)

REM Activate virtual environment
echo تفعيل البيئة الافتراضية...
call venv\Scripts\activate

REM Check if database exists
if not exist "db.sqlite3" (
    echo ⚠️  تحذير: قاعدة البيانات غير موجودة
    echo إنشاء قاعدة البيانات...
    python manage.py makemigrations
    python manage.py migrate
    echo.
    echo يرجى إنشاء مستخدم مدير:
    echo python manage.py createsuperuser
    echo.
)

echo.
echo تشغيل الخادم...
echo Backend سيعمل على: http://localhost:8000
echo.
echo للخروج، اضغط Ctrl+C
echo.

python manage.py runserver
