# نظام إدارة مجزرة الدجاج - King's Poultry Slaughterhouse Management System

نظام إدارة شامل لمجزرة الدجاج مبني باستخدام Django للخلفية و React للمقدمة.

## المميزات

### 🏢 إدارة المخزون
- إضافة وتعديل وحذف عناصر المخزون
- دعم أنواع مختلفة من الدجاج (0.8kg - 2.0kg)
- إضافة منتجات مخصصة
- تصنيف المخزون حسب نوع المالك (الملك / الكفيل)
- فلترة البيانات حسب نوع المالك والتاريخ

### 💰 إدارة المبيعات
- تسجيل المبيعات مع تفاصيل العملاء
- دعم طرق دفع متعددة (نقداً، بطاقة ائتمان، تحويل بنكي، شيك)
- إدارة الأرصدة المتبقية
- تتبع حالة المبيعات

### 💸 إدارة المصروفات
- تسجيل المصروفات مع التصنيف
- البحث في الملاحظات والوصف
- فلترة حسب النوع والتاريخ
- تقارير مفصلة للمصروفات

### 🚚 إدارة الشحنات
- تتبع شحنات الدجاج من الموردين
- إدارة تواريخ التسليم المتوقعة والفعلية
- تتبع حالة الشحنات

### 📊 التقارير والتحليلات
- لوحة تحكم تفاعلية
- تقارير المخزون والمبيعات والمصروفات
- تقارير الأرباح والخسائر
- رسوم بيانية وإحصائيات

### 👥 إدارة المستخدمين
- نظام تسجيل دخول آمن
- أدوار مختلفة للمستخدمين (مدير، مشرف، مشغل)
- إدارة الملفات الشخصية

## التقنيات المستخدمة

### Backend (Django)
- Django 4.2.7
- Django REST Framework
- Django CORS Headers
- JWT Authentication
- SQLite Database
- Django Filters

### Frontend (React)
- React 18.2.0
- React Router DOM
- React Query
- React Hook Form
- Tailwind CSS
- Lucide React Icons
- React Hot Toast

## التثبيت والإعداد

### المتطلبات الأساسية
- Python 3.8+
- Node.js 16+
- npm أو yarn

### إعداد Backend

1. **إنشاء البيئة الافتراضية**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # على Linux/Mac
# أو
venv\Scripts\activate  # على Windows
```

2. **تثبيت المتطلبات**
```bash
pip install -r requirements.txt
```

3. **إعداد قاعدة البيانات**
```bash
python manage.py makemigrations
python manage.py migrate
```

4. **إنشاء مستخدم مدير**
```bash
python manage.py createsuperuser
```

5. **تشغيل الخادم**
```bash
python manage.py runserver
```

### إعداد Frontend

1. **تثبيت المتطلبات**
```bash
cd frontend
npm install
```

2. **تشغيل التطبيق**
```bash
npm start
```

## هيكل المشروع

```
PoultrySlaughterhouseWeb/
├── backend/
│   ├── poultry_slaughterhouse/     # إعدادات Django الرئيسية
│   ├── users/                      # تطبيق إدارة المستخدمين
│   ├── inventory/                  # تطبيق إدارة المخزون
│   ├── sales/                      # تطبيق إدارة المبيعات
│   ├── expenses/                   # تطبيق إدارة المصروفات
│   ├── shipments/                  # تطبيق إدارة الشحنات
│   ├── reports/                    # تطبيق التقارير
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── components/             # مكونات React
│   │   ├── pages/                  # صفحات التطبيق
│   │   ├── contexts/               # React Contexts
│   │   ├── services/               # خدمات API
│   │   └── ...
│   └── package.json
└── README.md
```

## استخدام النظام

### تسجيل الدخول
1. افتح التطبيق في المتصفح
2. سجل الدخول باستخدام بيانات المستخدم المدير
3. ستتم توجيهك إلى لوحة التحكم

### إدارة المخزون
1. انتقل إلى صفحة "المخزون"
2. اختر نوع المنتج (دجاج كامل أو منتج مخصص)
3. اختر نوع المالك (الملك أو الكفيل)
4. أدخل التفاصيل المطلوبة
5. اضغط "إضافة مخزون"

### فلترة البيانات
- استخدم أزرار الفلترة لعرض البيانات حسب نوع المالك
- استخدم حقول التاريخ لفلترة البيانات حسب الفترة الزمنية
- استخدم البحث للعثور على عناصر محددة

### التقارير
1. انتقل إلى صفحة "التقارير"
2. اختر نوع التقرير المطلوب
3. حدد الفترة الزمنية
4. اضغط "إنشاء التقرير"

## API Endpoints

### Authentication
- `POST /api/auth/login/` - تسجيل الدخول
- `POST /api/auth/register/` - تسجيل مستخدم جديد
- `GET /api/auth/profile/` - الحصول على الملف الشخصي

### Inventory
- `GET /api/inventory/items/` - قائمة المخزون
- `POST /api/inventory/items/` - إضافة مخزون جديد
- `PUT /api/inventory/items/{id}/` - تحديث المخزون
- `DELETE /api/inventory/items/{id}/` - حذف المخزون

### Sales
- `GET /api/sales/sales/` - قائمة المبيعات
- `POST /api/sales/sales/` - إضافة بيع جديد
- `PUT /api/sales/sales/{id}/` - تحديث البيع

### Expenses
- `GET /api/expenses/expenses/` - قائمة المصروفات
- `POST /api/expenses/expenses/` - إضافة مصروف جديد
- `PUT /api/expenses/expenses/{id}/` - تحديث المصروف

### Reports
- `GET /api/reports/dashboard/` - إحصائيات لوحة التحكم
- `GET /api/reports/inventory/` - تقرير المخزون
- `GET /api/reports/sales/` - تقرير المبيعات
- `GET /api/reports/expenses/` - تقرير المصروفات

## المساهمة

1. Fork المشروع
2. أنشئ فرع جديد للميزة (`git checkout -b feature/AmazingFeature`)
3. Commit التغييرات (`git commit -m 'Add some AmazingFeature'`)
4. Push إلى الفرع (`git push origin feature/AmazingFeature`)
5. افتح Pull Request

## الترخيص

هذا المشروع مرخص تحت رخصة MIT - انظر ملف [LICENSE](LICENSE) للتفاصيل.

## الدعم

للدعم والمساعدة، يرجى التواصل عبر:
- البريد الإلكتروني: support@example.com
- الهاتف: +966-XX-XXX-XXXX

## الإصدارات

- **v1.0.0** - الإصدار الأولي مع جميع الميزات الأساسية

