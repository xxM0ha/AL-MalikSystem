#!/usr/bin/env python
"""
Script to set up flexible expense categories from C# program
"""

import os
import sys
import django
from datetime import date, timedelta
from decimal import Decimal
from django.db.models import Sum

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from django.contrib.auth.models import User
from expenses.models import Expense, ExpenseCategory


def setup_flexible_expenses():
    """Set up flexible expense categories and sample data"""
    
    # Get or create admin user
    admin_user, created = User.objects.get_or_create(
        username='admin',
        defaults={
            'email': 'admin@poultry.com',
            'first_name': 'Admin',
            'last_name': 'User',
            'is_staff': True,
            'is_superuser': True
        }
    )
    if created:
        admin_user.set_password('admin123')
        admin_user.save()
        print("✅ Created admin user")
    else:
        print("✅ Admin user already exists")
    
    # C# program expense categories (exact match)
    expense_categories = [
        ('رواتب', 'مصاريف الرواتب والمرتبات للموظفين'),
        ('إيجار', 'مصاريف إيجار المحل أو المستودع'),
        ('كهرباء', 'مصاريف الكهرباء والطاقة'),
        ('ماء', 'مصاريف الماء والخدمات'),
        ('غاز', 'مصاريف الغاز والوقود'),
        ('صيانة', 'مصاريف الصيانة والإصلاح'),
        ('مشتريات', 'مصاريف المشتريات والمواد'),
        ('نقل', 'مصاريف النقل والتوصيل'),
        ('تأمين', 'مصاريف التأمين والحماية'),
        ('ضرائب', 'مصاريف الضرائب والرسوم الحكومية'),
        ('أخرى', 'مصاريف متنوعة أخرى'),
    ]
    
    # Create categories
    created_categories = {}
    for name, description in expense_categories:
        category, created = ExpenseCategory.objects.get_or_create(
            name=name,
            defaults={
                'description': description,
                'is_active': True,
                'created_by': admin_user
            }
        )
        created_categories[name] = category
        if created:
            print(f"✅ Created category: {name}")
        else:
            print(f"✅ Category exists: {name}")
    
    # Sample expense data for each category
    expense_data = [
        ('رواتب', 'راتب الموظف الأول', Decimal('800000'), 'موظف 1'),
        ('رواتب', 'راتب الموظف الثاني', Decimal('750000'), 'موظف 2'),
        ('إيجار', 'إيجار المحل الشهري', Decimal('500000'), 'مالك العقار'),
        ('كهرباء', 'فاتورة الكهرباء', Decimal('150000'), 'وزارة الكهرباء'),
        ('ماء', 'فاتورة الماء', Decimal('50000'), 'أمانة بغداد'),
        ('غاز', 'اسطوانات الغاز', Decimal('75000'), 'مورد الغاز'),
        ('صيانة', 'صيانة المعدات', Decimal('200000'), 'فني الصيانة'),
        ('صيانة', 'قطع غيار', Decimal('100000'), 'محل قطع الغيار'),
        ('مشتريات', 'مواد التعبئة والتغليف', Decimal('300000'), 'مورد المواد'),
        ('مشتريات', 'مواد التنظيف', Decimal('80000'), 'مورد المنظفات'),
        ('نقل', 'تكاليف النقل والتوصيل', Decimal('120000'), 'شركة النقل'),
        ('تأمين', 'تأمين المحل', Decimal('250000'), 'شركة التأمين'),
        ('ضرائب', 'ضرائب ورسوم حكومية', Decimal('180000'), 'دائرة الضرائب'),
        ('أخرى', 'مصاريف متنوعة', Decimal('90000'), 'متفرقات'),
        ('أخرى', 'إعلانات وتسويق', Decimal('150000'), 'شركة الإعلان'),
    ]
    
    # Create expenses
    created_count = 0
    for i, (category_name, description, amount, supplier) in enumerate(expense_data):
        category = created_categories.get(category_name)
        if category:
            expense_date = date.today() - timedelta(days=i)
            
            expense = Expense.objects.create(
                category=category,
                description=description,
                amount=amount,
                supplier_name=supplier,
                expense_date=expense_date,
                remarks=f"مصروف {category_name} - {description}",
                created_by=admin_user
            )
            created_count += 1
            print(f"✅ Created expense: {category_name} - {amount} IQD")
    
    print(f"\n🎉 Successfully set up flexible expense system!")
    print(f"📊 Summary:")
    print(f"   - {len(created_categories)} categories created")
    print(f"   - {created_count} expenses created")
    print(f"\n🔗 Access admin panel at: http://192.168.0.102:8000/admin/")
    print(f"👤 Login with: admin / admin123")
    
    # Show category summary
    print(f"\n📋 Expense Categories Summary:")
    for category_name, category in created_categories.items():
        expenses = Expense.objects.filter(category=category, is_deleted=False)
        count = expenses.count()
        total = expenses.aggregate(total=Sum('amount'))['total'] or Decimal('0')
        print(f"   - {category_name}: {count} expenses, {total:,} IQD")
    
    print(f"\n✨ Features:")
    print(f"   - Flexible categories (create new ones on the fly)")
    print(f"   - Category management in admin panel")
    print(f"   - Upsert functionality for categories")
    print(f"   - Category filtering and search")


if __name__ == '__main__':
    try:
        setup_flexible_expenses()
    except Exception as e:
        print(f"❌ Error setting up flexible expenses: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
