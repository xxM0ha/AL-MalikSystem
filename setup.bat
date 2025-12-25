@echo off
chcp 65001 > nul
echo ========================================
echo   إعداد نظام إدارة مجزرة الدجاج
echo ========================================

echo.
echo التحقق من المتطلبات الأساسية...

REM Check Python
python --version > nul 2>&1
if errorlevel 1 (
    echo ❌ خطأ: Python غير مثبت أو غير موجود في PATH
    echo يرجى تثبيت Python 3.8+ من https://www.python.org/downloads/
    pause
    exit /b 1
) else (
    echo ✅ Python مثبت
)

REM Check Node.js
node --version > nul 2>&1
if errorlevel 1 (
    echo ❌ خطأ: Node.js غير مثبت أو غير موجود في PATH
    echo يرجى تثبيت Node.js 16+ من https://nodejs.org/
    pause
    exit /b 1
) else (
    echo ✅ Node.js مثبت
)

echo.
echo 1. إعداد Backend...
cd backend

REM Create virtual environment
echo إنشاء البيئة الافتراضية...
python -m venv venv
if errorlevel 1 (
    echo ❌ خطأ في إنشاء البيئة الافتراضية
    pause
    exit /b 1
)

REM Activate virtual environment
echo تفعيل البيئة الافتراضية...
call venv\Scripts\activate
if errorlevel 1 (
    echo ❌ خطأ في تفعيل البيئة الافتراضية
    pause
    exit /b 1
)

REM Install requirements
echo تثبيت المتطلبات...
pip install -r requirements.txt
if errorlevel 1 (
    echo ❌ خطأ في تثبيت المتطلبات
    pause
    exit /b 1
)

REM Run migrations
echo إنشاء ملفات الترحيل...
python manage.py makemigrations
if errorlevel 1 (
    echo ❌ خطأ في إنشاء ملفات الترحيل
    pause
    exit /b 1
)

echo تطبيق الترحيلات...
python manage.py migrate
if errorlevel 1 (
    echo ❌ خطأ في تطبيق الترحيلات
    pause
    exit /b 1
)

echo.
echo 2. إعداد Frontend...
cd ..\frontend

REM Install dependencies
echo تثبيت التبعيات...
npm install
if errorlevel 1 (
    echo ❌ خطأ في تثبيت التبعيات
    pause
    exit /b 1
)

echo.
echo 3. إنشاء ملفات البيئة...

REM Create frontend .env file
echo REACT_APP_API_URL=http://localhost:8000/api > .env

REM Create backend .env file
cd ..\backend
echo DEBUG=True > .env
echo SECRET_KEY=django-insecure-your-secret-key-here > .env
echo ALLOWED_HOSTS=localhost,127.0.0.1 >> .env

echo.
echo ========================================
echo   تم الإعداد بنجاح! ✅
echo ========================================
echo.
echo لتشغيل النظام:
echo.
echo 1. تشغيل Backend:
echo    - افتح terminal جديد
echo    - cd backend
echo    - venv\Scripts\activate
echo    - python manage.py runserver
echo.
echo 2. تشغيل Frontend:
echo    - افتح terminal آخر
echo    - cd frontend
echo    - npm start
echo.
echo 3. إنشاء مستخدم مدير:
echo    - في terminal Backend
echo    - python manage.py createsuperuser
echo.
echo الروابط:
echo - Backend: http://localhost:8000
echo - Frontend: http://localhost:3000
echo.
echo ========================================
pause

