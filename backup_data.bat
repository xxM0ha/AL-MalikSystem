@echo off
chcp 65001 > nul
echo ========================================
echo   نسخ احتياطي لقاعدة البيانات والملفات
echo ========================================

echo.
echo إنشاء مجلد النسخ الاحتياطي...

REM Create backup directory with timestamp
set TIMESTAMP=%date:~-4,4%-%date:~-10,2%-%date:~-7,2%_%time:~0,2%-%time:~3,2%-%time:~6,2%
set TIMESTAMP=%TIMESTAMP: =0%
set BACKUP_DIR=backup_%TIMESTAMP%

mkdir %BACKUP_DIR%
if errorlevel 1 (
    echo ❌ خطأ في إنشاء مجلد النسخ الاحتياطي
    pause
    exit /b 1
)

echo ✅ تم إنشاء مجلد: %BACKUP_DIR%
echo.

echo 1. نسخ قاعدة البيانات...
if exist "backend\db.sqlite3" (
    copy "backend\db.sqlite3" "%BACKUP_DIR%\db.sqlite3"
    echo ✅ تم نسخ قاعدة البيانات
) else (
    echo ⚠️  تحذير: قاعدة البيانات غير موجودة
)

echo.
echo 2. نسخ ملفات البيئة...
if exist "backend\.env" (
    copy "backend\.env" "%BACKUP_DIR%\backend_env.txt"
    echo ✅ تم نسخ إعدادات Backend
)

if exist "frontend\.env" (
    copy "frontend\.env" "%BACKUP_DIR%\frontend_env.txt"
    echo ✅ تم نسخ إعدادات Frontend
)

echo.
echo 3. نسخ ملفات الترحيل...
if exist "backend\users\migrations" (
    xcopy "backend\users\migrations" "%BACKUP_DIR%\migrations\users\" /E /I /Y > nul
    echo ✅ تم نسخ ترحيلات المستخدمين
)

if exist "backend\inventory\migrations" (
    xcopy "backend\inventory\migrations" "%BACKUP_DIR%\migrations\inventory\" /E /I /Y > nul
    echo ✅ تم نسخ ترحيلات المخزون
)

if exist "backend\sales\migrations" (
    xcopy "backend\sales\migrations" "%BACKUP_DIR%\migrations\sales\" /E /I /Y > nul
    echo ✅ تم نسخ ترحيلات المبيعات
)

if exist "backend\expenses\migrations" (
    xcopy "backend\expenses\migrations" "%BACKUP_DIR%\migrations\expenses\" /E /I /Y > nul
    echo ✅ تم نسخ ترحيلات المصروفات
)

if exist "backend\shipments\migrations" (
    xcopy "backend\shipments\migrations" "%BACKUP_DIR%\migrations\shipments\" /E /I /Y > nul
    echo ✅ تم نسخ ترحيلات الشحنات
)

echo.
echo 4. نسخ الملفات المرفقة (إذا وجدت)...
if exist "backend\media" (
    xcopy "backend\media" "%BACKUP_DIR%\media\" /E /I /Y > nul
    echo ✅ تم نسخ الملفات المرفقة
) else (
    echo ℹ️  لا توجد ملفات مرفقة
)

echo.
echo 5. إنشاء ملف معلومات النسخ الاحتياطي...
echo معلومات النسخ الاحتياطي > "%BACKUP_DIR%\backup_info.txt"
echo التاريخ: %date% %time% >> "%BACKUP_DIR%\backup_info.txt"
echo. >> "%BACKUP_DIR%\backup_info.txt"
echo محتويات النسخ الاحتياطي: >> "%BACKUP_DIR%\backup_info.txt"
echo - قاعدة البيانات (db.sqlite3) >> "%BACKUP_DIR%\backup_info.txt"
echo - ملفات الترحيل >> "%BACKUP_DIR%\backup_info.txt"
echo - ملفات البيئة >> "%BACKUP_DIR%\backup_info.txt"
echo - الملفات المرفقة >> "%BACKUP_DIR%\backup_info.txt"
echo. >> "%BACKUP_DIR%\backup_info.txt"
echo تعليمات الاستعادة: >> "%BACKUP_DIR%\backup_info.txt"
echo 1. انسخ db.sqlite3 إلى backend\ >> "%BACKUP_DIR%\backup_info.txt"
echo 2. انسخ ملفات الترحيل إلى المجلدات المناسبة >> "%BACKUP_DIR%\backup_info.txt"
echo 3. انسخ الملفات المرفقة إلى backend\media\ >> "%BACKUP_DIR%\backup_info.txt"

echo.
echo ========================================
echo   تم إنشاء النسخ الاحتياطي بنجاح! ✅
echo ========================================
echo.
echo موقع النسخ الاحتياطي: %BACKUP_DIR%
echo.
echo للاستعادة على جهاز جديد:
echo 1. انسخ مجلد %BACKUP_DIR% إلى الجهاز الجديد
echo 2. شغل setup.bat على الجهاز الجديد
echo 3. انسخ db.sqlite3 إلى backend\
echo 4. انسخ الملفات المرفقة إلى backend\media\
echo.
echo ========================================
pause
