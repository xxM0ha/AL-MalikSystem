# دليل البدء السريع - نقل التطبيق إلى جهاز جديد

## 🚀 نقل التطبيق إلى جهاز جديد

### الخطوة 1: تحضير الجهاز القديم

1. **إنشاء نسخة احتياطية**
   ```bash
   # شغل سكريبت النسخ الاحتياطي
   backup_data.bat
   ```

2. **نسخ الملفات**
   - انسخ مجلد المشروع بالكامل إلى USB أو Google Drive
   - انسخ مجلد النسخ الاحتياطي `backup_YYYY-MM-DD_HH-MM-SS`

### الخطوة 2: إعداد الجهاز الجديد

#### المتطلبات الأساسية:
- **Python 3.8+**: [تحميل](https://www.python.org/downloads/)
- **Node.js 16+**: [تحميل](https://nodejs.org/)

#### الإعداد السريع:

1. **نسخ الملفات**
   - انسخ مجلد المشروع إلى الجهاز الجديد
   - انسخ مجلد النسخ الاحتياطي

2. **تشغيل الإعداد التلقائي**
   ```bash
   # على Windows
   setup.bat
   
   # على Linux/macOS
   chmod +x setup.sh
   ./setup.sh
   ```

3. **استعادة البيانات**
   ```bash
   # على Windows
   restore_data.bat
   ```

4. **تشغيل النظام**
   ```bash
   # تشغيل النظام بالكامل
   run_all.bat
   ```

## 📋 قائمة الملفات المهمة

### سكريبتات التشغيل:
- `setup.bat` / `setup.sh` - إعداد النظام
- `run_backend.bat` - تشغيل Backend فقط
- `run_frontend.bat` - تشغيل Frontend فقط
- `run_all.bat` - تشغيل النظام بالكامل

### سكريبتات البيانات:
- `backup_data.bat` - نسخ احتياطي للبيانات
- `restore_data.bat` - استعادة البيانات

### الملفات المهمة:
- `DEPLOYMENT_GUIDE.md` - دليل النشر المفصل
- `README.md` - دليل المستخدم
- `requirements.txt` - متطلبات Python
- `package.json` - متطلبات Node.js

## 🔧 استكشاف الأخطاء السريع

### مشاكل شائعة:

#### 1. خطأ "Python غير مثبت"
```bash
# تحميل وتثبيت Python من الموقع الرسمي
# تأكد من تفعيل "Add to PATH" أثناء التثبيت
```

#### 2. خطأ "Node.js غير مثبت"
```bash
# تحميل وتثبيت Node.js من الموقع الرسمي
# تأكد من تثبيت npm مع Node.js
```

#### 3. خطأ في قاعدة البيانات
```bash
# حذف قاعدة البيانات وإعادة إنشاؤها
rm backend/db.sqlite3
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
```

#### 4. خطأ في الاتصال
```bash
# تأكد من تشغيل Backend أولاً
# تأكد من صحة عنوان API في frontend/.env
```

## 🌐 الروابط المهمة

بعد التشغيل:
- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:8000
- **Admin Panel**: http://localhost:8000/admin

## 📞 الدعم

إذا واجهت أي مشاكل:
1. راجع `DEPLOYMENT_GUIDE.md` للحلول المفصلة
2. تحقق من سجلات الأخطاء في Terminal
3. تأكد من تثبيت جميع المتطلبات الأساسية

## ⚡ نصائح سريعة

### لتشغيل سريع:
```bash
# 1. شغل الإعداد
setup.bat

# 2. استعد البيانات
restore_data.bat

# 3. شغل النظام
run_all.bat
```

### لإيقاف النظام:
- اضغط `Ctrl+C` في كل terminal
- أو أغلق نوافذ Terminal

### لتحديث النظام:
```bash
# تحديث Backend
cd backend
venv\Scripts\activate
pip install --upgrade -r requirements.txt

# تحديث Frontend
cd frontend
npm update
```

---

**ملاحظة**: تأكد من قراءة `DEPLOYMENT_GUIDE.md` للحصول على معلومات مفصلة حول النشر والاستكشاف.
