# دليل نشر نظام إدارة مجزرة الدجاج - Deployment Guide

## نظرة عامة
هذا الدليل يساعدك في نقل وتشغيل نظام إدارة مجزرة الدجاج على جهاز كمبيوتر جديد.

## المتطلبات الأساسية

### 1. متطلبات النظام
- **نظام التشغيل**: Windows 10/11, macOS, أو Linux
- **المعالج**: Intel Core i3 أو AMD Ryzen 3 أو أحدث
- **الذاكرة**: 4GB RAM على الأقل (8GB موصى بها)
- **مساحة التخزين**: 2GB مساحة خالية على الأقل
- **الشبكة**: اتصال بالإنترنت لتثبيت المتطلبات

### 2. البرامج المطلوبة
- **Python 3.8+**: [تحميل Python](https://www.python.org/downloads/)
- **Node.js 16+**: [تحميل Node.js](https://nodejs.org/)
- **Git**: [تحميل Git](https://git-scm.com/)

## خطوات النشر

### الخطوة 1: تحضير الملفات

#### خيار أ: نسخ الملفات مباشرة
1. انسخ مجلد المشروع بالكامل إلى الجهاز الجديد
2. تأكد من نسخ جميع الملفات والملفات الفرعية

#### خيار ب: استخدام Git (موصى به)
```bash
# على الجهاز الجديد
git clone <repository-url>
cd PoultrySlaughterhouseWeb
```

### الخطوة 2: إعداد Backend

#### 2.1 تثبيت Python والبيئة الافتراضية
```bash
# تأكد من تثبيت Python
python --version

# انتقل إلى مجلد Backend
cd backend

# إنشاء البيئة الافتراضية
python -m venv venv

# تفعيل البيئة الافتراضية
# على Windows:
venv\Scripts\activate
# على macOS/Linux:
source venv/bin/activate
```

#### 2.2 تثبيت المتطلبات
```bash
# تثبيت المتطلبات
pip install -r requirements.txt
```

#### 2.3 إعداد قاعدة البيانات
```bash
# إنشاء ملفات الترحيل
python manage.py makemigrations

# تطبيق الترحيلات
python manage.py migrate

# إنشاء مستخدم مدير جديد
python manage.py createsuperuser
```

#### 2.4 إعداد متغيرات البيئة (اختياري)
```bash
# إنشاء ملف .env في مجلد backend
touch .env

# إضافة المتغيرات المطلوبة
echo "DEBUG=True" >> .env
echo "SECRET_KEY=your-secret-key-here" >> .env
echo "ALLOWED_HOSTS=localhost,127.0.0.1" >> .env
```

#### 2.5 اختبار Backend
```bash
# تشغيل الخادم
python manage.py runserver

# افتح المتصفح على http://localhost:8000
# يجب أن ترى صفحة Django الافتراضية
```

### الخطوة 3: إعداد Frontend

#### 3.1 تثبيت Node.js والتبعيات
```bash
# انتقل إلى مجلد Frontend
cd ../frontend

# تثبيت التبعيات
npm install
```

#### 3.2 إعداد متغيرات البيئة
```bash
# إنشاء ملف .env في مجلد frontend
touch .env

# إضافة عنوان API Backend
echo "REACT_APP_API_URL=http://localhost:8000/api" >> .env
```

#### 3.3 اختبار Frontend
```bash
# تشغيل التطبيق
npm start

# افتح المتصفح على http://localhost:3000
# يجب أن ترى واجهة تسجيل الدخول
```

## سكريبتات التشغيل السريع

### سكريبت Windows (setup.bat)
```batch
@echo off
echo ========================================
echo   إعداد نظام إدارة مجزرة الدجاج
echo ========================================

echo.
echo 1. إعداد Backend...
cd backend
python -m venv venv
call venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
echo.
echo 2. إعداد Frontend...
cd ..\frontend
npm install
echo.
echo 3. إنشاء ملفات البيئة...
echo REACT_APP_API_URL=http://localhost:8000/api > .env
cd ..\backend
echo DEBUG=True > .env
echo SECRET_KEY=your-secret-key-here >> .env
echo ALLOWED_HOSTS=localhost,127.0.0.1 >> .env
echo.
echo ========================================
echo   تم الإعداد بنجاح!
echo ========================================
echo.
echo لتشغيل النظام:
echo 1. افتح terminal جديد
echo 2. cd backend && venv\Scripts\activate && python manage.py runserver
echo 3. افتح terminal آخر
echo 4. cd frontend && npm start
echo.
pause
```

### سكريبت Linux/macOS (setup.sh)
```bash
#!/bin/bash

echo "========================================"
echo "  إعداد نظام إدارة مجزرة الدجاج"
echo "========================================"

echo ""
echo "1. إعداد Backend..."
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate

echo ""
echo "2. إعداد Frontend..."
cd ../frontend
npm install

echo ""
echo "3. إنشاء ملفات البيئة..."
echo "REACT_APP_API_URL=http://localhost:8000/api" > .env
cd ../backend
echo "DEBUG=True" > .env
echo "SECRET_KEY=your-secret-key-here" >> .env
echo "ALLOWED_HOSTS=localhost,127.0.0.1" >> .env

echo ""
echo "========================================"
echo "  تم الإعداد بنجاح!"
echo "========================================"
echo ""
echo "لتشغيل النظام:"
echo "1. افتح terminal جديد"
echo "2. cd backend && source venv/bin/activate && python manage.py runserver"
echo "3. افتح terminal آخر"
echo "4. cd frontend && npm start"
echo ""
```

## سكريبتات التشغيل

### تشغيل Backend (run_backend.bat)
```batch
@echo off
cd backend
call venv\Scripts\activate
python manage.py runserver
```

### تشغيل Frontend (run_frontend.bat)
```batch
@echo off
cd frontend
npm start
```

### تشغيل النظام بالكامل (run_all.bat)
```batch
@echo off
echo تشغيل نظام إدارة مجزرة الدجاج...
echo.
echo 1. تشغيل Backend...
start "Backend" cmd /k "cd backend && venv\Scripts\activate && python manage.py runserver"
echo.
echo 2. انتظار 5 ثواني...
timeout /t 5 /nobreak > nul
echo.
echo 3. تشغيل Frontend...
start "Frontend" cmd /k "cd frontend && npm start"
echo.
echo تم تشغيل النظام!
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
pause
```

## استكشاف الأخطاء

### مشاكل شائعة وحلولها

#### 1. خطأ في تثبيت Python
```bash
# تأكد من تثبيت Python
python --version
# أو
python3 --version

# إذا لم يتم التعرف على Python، أضفه إلى PATH
```

#### 2. خطأ في تثبيت Node.js
```bash
# تأكد من تثبيت Node.js
node --version
npm --version

# إذا لم يتم التعرف على Node.js، أعد تثبيته
```

#### 3. خطأ في تثبيت التبعيات
```bash
# Backend
pip install --upgrade pip
pip install -r requirements.txt

# Frontend
npm cache clean --force
npm install
```

#### 4. خطأ في قاعدة البيانات
```bash
# حذف قاعدة البيانات وإعادة إنشاؤها
rm backend/db.sqlite3
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
```

#### 5. خطأ في الاتصال بين Frontend و Backend
```bash
# تأكد من تشغيل Backend أولاً
# تأكد من صحة عنوان API في ملف .env
# تأكد من عدم وجود CORS issues
```

#### 6. خطأ في المنافذ
```bash
# إذا كان المنفذ 8000 مشغول
python manage.py runserver 8001

# إذا كان المنفذ 3000 مشغول
npm start -- --port 3001
```

## النسخ الاحتياطي واستعادة البيانات

### نسخ قاعدة البيانات
```bash
# نسخ قاعدة البيانات
cp backend/db.sqlite3 backup_db.sqlite3

# نسخ الملفات المرفقة (إذا وجدت)
cp -r backend/media/ backup_media/
```

### استعادة قاعدة البيانات
```bash
# استعادة قاعدة البيانات
cp backup_db.sqlite3 backend/db.sqlite3

# استعادة الملفات المرفقة
cp -r backup_media/ backend/media/
```

## التحديثات والصيانة

### تحديث النظام
```bash
# تحديث Backend
cd backend
source venv/bin/activate  # أو venv\Scripts\activate على Windows
pip install --upgrade -r requirements.txt

# تحديث Frontend
cd ../frontend
npm update
```

### تنظيف النظام
```bash
# تنظيف Python cache
find . -type d -name "__pycache__" -exec rm -r {} +
find . -name "*.pyc" -delete

# تنظيف Node.js cache
npm cache clean --force
rm -rf node_modules
npm install
```

## الأمان

### إعدادات الأمان الموصى بها
```python
# في backend/poultry_slaughterhouse/settings.py
DEBUG = False  # في الإنتاج
ALLOWED_HOSTS = ['your-domain.com', 'localhost']
SECURE_SSL_REDIRECT = True  # إذا كان لديك SSL
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
```

### إعدادات قاعدة البيانات للإنتاج
```python
# استخدام PostgreSQL بدلاً من SQLite
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'your_db_name',
        'USER': 'your_db_user',
        'PASSWORD': 'your_db_password',
        'HOST': 'localhost',
        'PORT': '5432',
    }
}
```

## الدعم والمساعدة

### معلومات الاتصال
- **البريد الإلكتروني**: support@example.com
- **الهاتف**: +966-XX-XXX-XXXX
- **ساعات العمل**: الأحد - الخميس، 9:00 ص - 5:00 م

### الموارد الإضافية
- [دليل Django](https://docs.djangoproject.com/)
- [دليل React](https://reactjs.org/docs/)
- [دليل Tailwind CSS](https://tailwindcss.com/docs)

---

**ملاحظة**: تأكد من قراءة جميع التعليمات بعناية قبل البدء في النشر. إذا واجهت أي مشاكل، راجع قسم استكشاف الأخطاء أو تواصل مع فريق الدعم.
