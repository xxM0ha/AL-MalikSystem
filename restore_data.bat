@echo off
chcp 65001 > nul
echo ========================================
echo   استعادة البيانات من النسخ الاحتياطي
echo ========================================

echo.
echo البحث عن مجلدات النسخ الاحتياطي...

REM Find backup directories
set BACKUP_FOUND=0
for /d %%i in (backup_*) do (
    if exist "%%i\db.sqlite3" (
        echo ✅ وجد: %%i
        set BACKUP_FOUND=1
    )
)

if %BACKUP_FOUND%==0 (
    echo ❌ خطأ: لم يتم العثور على مجلدات النسخ الاحتياطي
    echo تأكد من وجود مجلد backup_* يحتوي على db.sqlite3
    pause
    exit /b 1
)

echo.
echo اختر مجلد النسخ الاحتياطي:
echo.
set /a COUNT=1
for /d %%i in (backup_*) do (
    if exist "%%i\db.sqlite3" (
        echo %COUNT%. %%i
        set /a COUNT+=1
    )
)

echo.
set /p BACKUP_CHOICE="أدخل رقم المجلد: "

set /a COUNT=1
for /d %%i in (backup_*) do (
    if exist "%%i\db.sqlite3" (
        if %COUNT%==%BACKUP_CHOICE% (
            set BACKUP_DIR=%%i
            goto :restore
        )
        set /a COUNT+=1
    )
)

echo ❌ خطأ: اختيار غير صحيح
pause
exit /b 1

:restore
echo.
echo تم اختيار: %BACKUP_DIR%
echo.

echo التحقق من وجود Backend...
if not exist "backend" (
    echo ❌ خطأ: مجلد Backend غير موجود
    echo يرجى تشغيل setup.bat أولاً
    pause
    exit /b 1
)

echo.
echo 1. استعادة قاعدة البيانات...
if exist "%BACKUP_DIR%\db.sqlite3" (
    copy "%BACKUP_DIR%\db.sqlite3" "backend\db.sqlite3"
    echo ✅ تم استعادة قاعدة البيانات
) else (
    echo ❌ خطأ: ملف قاعدة البيانات غير موجود في النسخ الاحتياطي
    pause
    exit /b 1
)

echo.
echo 2. استعادة ملفات البيئة...
if exist "%BACKUP_DIR%\backend_env.txt" (
    copy "%BACKUP_DIR%\backend_env.txt" "backend\.env"
    echo ✅ تم استعادة إعدادات Backend
)

if exist "%BACKUP_DIR%\frontend_env.txt" (
    copy "%BACKUP_DIR%\frontend_env.txt" "frontend\.env"
    echo ✅ تم استعادة إعدادات Frontend
)

echo.
echo 3. استعادة ملفات الترحيل...
if exist "%BACKUP_DIR%\migrations" (
    if exist "%BACKUP_DIR%\migrations\users" (
        xcopy "%BACKUP_DIR%\migrations\users" "backend\users\migrations\" /E /I /Y > nul
        echo ✅ تم استعادة ترحيلات المستخدمين
    )
    
    if exist "%BACKUP_DIR%\migrations\inventory" (
        xcopy "%BACKUP_DIR%\migrations\inventory" "backend\inventory\migrations\" /E /I /Y > nul
        echo ✅ تم استعادة ترحيلات المخزون
    )
    
    if exist "%BACKUP_DIR%\migrations\sales" (
        xcopy "%BACKUP_DIR%\migrations\sales" "backend\sales\migrations\" /E /I /Y > nul
        echo ✅ تم استعادة ترحيلات المبيعات
    )
    
    if exist "%BACKUP_DIR%\migrations\expenses" (
        xcopy "%BACKUP_DIR%\migrations\expenses" "backend\expenses\migrations\" /E /I /Y > nul
        echo ✅ تم استعادة ترحيلات المصروفات
    )
    
    if exist "%BACKUP_DIR%\migrations\shipments" (
        xcopy "%BACKUP_DIR%\migrations\shipments" "backend\shipments\migrations\" /E /I /Y > nul
        echo ✅ تم استعادة ترحيلات الشحنات
    )
)

echo.
echo 4. استعادة الملفات المرفقة...
if exist "%BACKUP_DIR%\media" (
    if not exist "backend\media" mkdir "backend\media"
    xcopy "%BACKUP_DIR%\media" "backend\media\" /E /I /Y > nul
    echo ✅ تم استعادة الملفات المرفقة
) else (
    echo ℹ️  لا توجد ملفات مرفقة للاستعادة
)

echo.
echo ========================================
echo   تم استعادة البيانات بنجاح! ✅
echo ========================================
echo.
echo البيانات المستعادة:
echo - قاعدة البيانات: %BACKUP_DIR%\db.sqlite3
echo - ملفات البيئة
echo - ملفات الترحيل
echo - الملفات المرفقة
echo.
echo الخطوات التالية:
echo 1. شغل run_backend.bat لاختبار Backend
echo 2. شغل run_frontend.bat لاختبار Frontend
echo 3. تأكد من عمل النظام بشكل صحيح
echo.
echo ========================================
pause
