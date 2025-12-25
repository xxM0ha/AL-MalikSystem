#!/usr/bin/env python
"""
Script to create sample data for the Poultry Slaughterhouse admin panel
Run this script to populate the database with sample data for testing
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
from django.utils import timezone
from inventory.models import InventoryItem
from sales.models import Sale, SaleItem
from expenses.models import Expense
from shipments.models import ChickenShipment
from financial_fund.models import FinancialTransaction


def create_sample_data():
    """Create sample data for all models"""
    
    # Create admin user if not exists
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
    
    # Create sample inventory items
    inventory_items = []
    
    # Chicken items
    chicken_types = ['0.8 kg', '1.0 kg', '1.2 kg', '1.5 kg', 'custom']
    for i, chicken_type in enumerate(chicken_types):
        if chicken_type == 'custom':
            item = InventoryItem.objects.create(
                item_name=f"دجاج مخصص {i+1}",
                item_type='chicken',
                chicken_type='custom',
                custom_weight=Decimal('1.3'),
                custom_chicken_count=12,
                number_of_packets=5 + i,
                unit_price=Decimal('15.50'),
                owner_type='الملك',
                delivery_date=date.today() - timedelta(days=i),
                created_by=admin_user
            )
        else:
            item = InventoryItem.objects.create(
                item_name=chicken_type,
                item_type='chicken',
                chicken_type=chicken_type,
                number_of_packets=10 + i,
                unit_price=Decimal('12.00') + Decimal(i),
                owner_type='الملك' if i % 2 == 0 else 'الكفيل',
                delivery_date=date.today() - timedelta(days=i),
                created_by=admin_user
            )
        inventory_items.append(item)
    
    # Custom items
    custom_items = [
        ('صدور الدجاج', Decimal('0.25'), 20),
        ('أجنحة الدجاج', Decimal('0.15'), 30),
        ('أرجل الدجاج', Decimal('0.30'), 15),
    ]
    
    for name, weight, pieces in custom_items:
        item = InventoryItem.objects.create(
            item_name=name,
            item_type='custom',
            custom_item_name=name,
            piece_weight=weight,
            pieces_per_packet=pieces,
            number_of_packets=8,
            unit_price=weight * Decimal('50.00'),
            owner_type='الملك',
            delivery_date=date.today() - timedelta(days=5),
            created_by=admin_user
        )
        inventory_items.append(item)
    
    print(f"✅ Created {len(inventory_items)} inventory items")
    
    # Create sample sales
    customers = ['أحمد محمد', 'فاطمة علي', 'محمد حسن', 'عائشة أحمد', 'علي محمود']
    payment_methods = ['نقداً', 'بطاقة ائتمان', 'تحويل بنكي']
    
    for i in range(10):
        sale = Sale.objects.create(
            invoice_number=f"INV-{2024:04d}-{i+1:03d}",
            customer_name=customers[i % len(customers)],
            customer_phone=f"07{i+1:08d}",
            total_amount=Decimal('150.00') + Decimal(i * 25),
            paid_amount=Decimal('100.00') + Decimal(i * 20),
            remaining_amount=Decimal('50.00') + Decimal(i * 5),
            payment_method=payment_methods[i % len(payment_methods)],
            status='completed',
            sale_date=date.today() - timedelta(days=i),
            remarks=f"بيع رقم {i+1}",
            created_by=admin_user
        )
        
        # Add sale items
        for j in range(2):
            inventory_item = inventory_items[i % len(inventory_items)]
            SaleItem.objects.create(
                sale=sale,
                product_name=inventory_item.item_name,
                quantity=Decimal('2.0') + Decimal(j),
                unit_price=inventory_item.unit_price,
                total_price=(Decimal('2.0') + Decimal(j)) * inventory_item.unit_price
            )
    
    print("✅ Created 10 sales with items")
    
    # Create sample expenses with C# program categories
    categories = ['رواتب', 'إيجار', 'كهرباء', 'ماء', 'غاز', 'صيانة', 'مشتريات', 'نقل', 'تأمين', 'ضرائب', 'أخرى']
    suppliers = ['مورد 1', 'مورد 2', 'مورد 3', 'مورد 4', 'مورد 5']
    
    for i in range(15):
        category = categories[i % len(categories)]
        Expense.objects.create(
            description=f"مصروف {category} رقم {i+1}",
            category=category,
            amount=Decimal('50.00') + Decimal(i * 10),
            supplier_name=suppliers[i % len(suppliers)],
            expense_date=date.today() - timedelta(days=i),
            remarks=f"ملاحظات للمصروف رقم {i+1}",
            created_by=admin_user
        )
    
    print("✅ Created 15 expenses")
    
    # Create sample shipments
    suppliers = ['مورد الدجاج الأول', 'مورد الدجاج الثاني', 'مورد الدجاج الثالث']
    chicken_types = ['0.8 kg', '1.0 kg', '1.2 kg', '1.5 kg']
    statuses = ['pending', 'delivered']
    
    for i in range(8):
        ChickenShipment.objects.create(
            supplier_name=suppliers[i % len(suppliers)],
            supplier_phone=f"07{i+1:08d}",
            chicken_type=chicken_types[i % len(chicken_types)],
            quantity=100 + (i * 50),
            unit_price=Decimal('10.00') + Decimal(i),
            shipment_date=date.today() - timedelta(days=i),
            expected_delivery_date=date.today() + timedelta(days=i+1),
            actual_delivery_date=date.today() + timedelta(days=i) if i % 2 == 0 else None,
            status=statuses[i % len(statuses)],
            remarks=f"شحنة رقم {i+1}",
            created_by=admin_user
        )
    
    print("✅ Created 8 shipments")
    
    # Create sample financial transactions
    transaction_types = ['إيداع', 'سحب']
    
    for i in range(12):
        FinancialTransaction.objects.create(
            type=transaction_types[i % len(transaction_types)],
            amount=Decimal('1000.00') + Decimal(i * 100),
            date=timezone.now() - timedelta(days=i),
            notes=f"معاملة مالية رقم {i+1}",
            created_by=admin_user
        )
    
    print("✅ Created 12 financial transactions")
    
    print("\n🎉 Sample data created successfully!")
    print(f"📊 Summary:")
    print(f"   - {len(inventory_items)} inventory items")
    print(f"   - 10 sales with items")
    print(f"   - 15 expenses")
    print(f"   - 8 shipments")
    print(f"   - 12 financial transactions")
    print(f"\n🔗 Access admin panel at: http://192.168.0.102:8000/admin/")
    print(f"👤 Login with: admin / admin123")


if __name__ == '__main__':
    try:
        create_sample_data()
    except Exception as e:
        print(f"❌ Error creating sample data: {e}")
        sys.exit(1)
