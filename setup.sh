#!/bin/bash

# Set UTF-8 encoding
export LANG=en_US.UTF-8

echo "========================================"
echo "  إعداد نظام إدارة مجزرة الدجاج"
echo "========================================"

echo ""
echo "التحقق من المتطلبات الأساسية..."

# Check Python
if command -v python3 &> /dev/null; then
    echo "✅ Python3 مثبت"
    PYTHON_CMD="python3"
elif command -v python &> /dev/null; then
    echo "✅ Python مثبت"
    PYTHON_CMD="python"
else
    echo "❌ خطأ: Python غير مثبت"
    echo "يرجى تثبيت Python 3.8+ من https://www.python.org/downloads/"
    exit 1
fi

# Check Node.js
if command -v node &> /dev/null; then
    echo "✅ Node.js مثبت"
else
    echo "❌ خطأ: Node.js غير مثبت"
    echo "يرجى تثبيت Node.js 16+ من https://nodejs.org/"
    exit 1
fi

# Check npm
if command -v npm &> /dev/null; then
    echo "✅ npm مثبت"
else
    echo "❌ خطأ: npm غير مثبت"
    exit 1
fi

echo ""
echo "1. إعداد Backend..."
cd backend

# Create virtual environment
echo "إنشاء البيئة الافتراضية..."
$PYTHON_CMD -m venv venv
if [ $? -ne 0 ]; then
    echo "❌ خطأ في إنشاء البيئة الافتراضية"
    exit 1
fi

# Activate virtual environment
echo "تفعيل البيئة الافتراضية..."
source venv/bin/activate
if [ $? -ne 0 ]; then
    echo "❌ خطأ في تفعيل البيئة الافتراضية"
    exit 1
fi

# Install requirements
echo "تثبيت المتطلبات..."
pip install -r requirements.txt
if [ $? -ne 0 ]; then
    echo "❌ خطأ في تثبيت المتطلبات"
    exit 1
fi

# Run migrations
echo "إنشاء ملفات الترحيل..."
python manage.py makemigrations
if [ $? -ne 0 ]; then
    echo "❌ خطأ في إنشاء ملفات الترحيل"
    exit 1
fi

echo "تطبيق الترحيلات..."
python manage.py migrate
if [ $? -ne 0 ]; then
    echo "❌ خطأ في تطبيق الترحيلات"
    exit 1
fi

echo ""
echo "2. إعداد Frontend..."
cd ../frontend

# Install dependencies
echo "تثبيت التبعيات..."
npm install
if [ $? -ne 0 ]; then
    echo "❌ خطأ في تثبيت التبعيات"
    exit 1
fi

echo ""
echo "3. إنشاء ملفات البيئة..."

# Create frontend .env file
echo "REACT_APP_API_URL=http://localhost:8000/api" > .env

# Create backend .env file
cd ../backend
echo "DEBUG=True" > .env
echo "SECRET_KEY=django-insecure-your-secret-key-here" >> .env
echo "ALLOWED_HOSTS=localhost,127.0.0.1" >> .env

echo ""
echo "========================================"
echo "  تم الإعداد بنجاح! ✅"
echo "========================================"
echo ""
echo "لتشغيل النظام:"
echo ""
echo "1. تشغيل Backend:"
echo "   - افتح terminal جديد"
echo "   - cd backend"
echo "   - source venv/bin/activate"
echo "   - python manage.py runserver"
echo ""
echo "2. تشغيل Frontend:"
echo "   - افتح terminal آخر"
echo "   - cd frontend"
echo "   - npm start"
echo ""
echo "3. إنشاء مستخدم مدير:"
echo "   - في terminal Backend"
echo "   - python manage.py createsuperuser"
echo ""
echo "الروابط:"
echo "- Backend: http://localhost:8000"
echo "- Frontend: http://localhost:3000"
echo ""
echo "========================================"

