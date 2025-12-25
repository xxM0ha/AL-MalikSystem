#!/usr/bin/env python
"""
Script to add C# program expense categories to Django admin
"""

import os
import sys
import django
from datetime import date, timedelta
from decimal import Decimal

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from django.contrib.auth.models import User
from expenses.models import Expense


def add_c_sharp_expenses():
    """Add expenses with C# program categories"""
    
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
        'رواتب',
        'إيجار', 
        'كهرباء',
        'ماء',
        'غاز',
        'صيانة',
        'مشتريات',
        'نقل',
        'تأمين',
        'ضرائب',
        'أخرى'
    ]
    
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
    for i, (category, description, amount, supplier) in enumerate(expense_data):
        expense_date = date.today() - timedelta(days=i)
        
        expense = Expense.objects.create(
            category=category,
            description=description,
            amount=amount,
            supplier_name=supplier,
            expense_date=expense_date,
            remarks=f"مصروف {category} - {description}",
            created_by=admin_user
        )
        created_count += 1
        print(f"✅ Created expense: {category} - {amount} IQD")
    
    print(f"\n🎉 Successfully created {created_count} expenses!")
    print(f"📊 Categories covered: {len(set([data[0] for data in expense_data]))} out of {len(expense_categories)}")
    print(f"\n🔗 Access admin panel at: http://192.168.0.102:8000/admin/expenses/expense/")
    print(f"👤 Login with: admin / admin123")
    
    # Show category summary
    print(f"\n📋 Expense Categories Summary:")
    for category in expense_categories:
        count = len([data for data in expense_data if data[0] == category])
        total = sum([data[2] for data in expense_data if data[0] == category])
        print(f"   - {category}: {count} expenses, {total:,} IQD")


if __name__ == '__main__':
    try:
        add_c_sharp_expenses()
    except Exception as e:
        print(f"❌ Error creating expenses: {e}")
        sys.exit(1)
