#!/usr/bin/env python
"""
Test script to verify inventory management for sales updates and deletes
"""
import os
import sys
import django

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from django.db import transaction
from sales.models import Sale, SaleItem
from inventory.models import InventoryItem, InventoryTransaction
from django.contrib.auth.models import User
from datetime import date

def test_inventory_management():
    """Test inventory management for sales updates and deletes"""
    
    # Get or create a test user
    user, created = User.objects.get_or_create(
        username='test_user',
        defaults={'email': 'test@example.com'}
    )
    
    print("=== Testing Inventory Management for Sales ===")
    
    # Create test inventory items
    with transaction.atomic():
        # Create inventory item 1
        inventory1 = InventoryItem.objects.create(
            item_name="دجاج كامل 1.5 كيلو",
            item_type="chicken",
            chicken_type="1.5 kg",
            piece_weight=1.5,
            pieces_per_packet=10,
            number_of_packets=5,  # 5 packets = 50 pieces
            unit_price=25.0,
            owner_type="الملك",
            delivery_date=date.today(),
            created_by=user
        )
        
        # Create inventory item 2
        inventory2 = InventoryItem.objects.create(
            item_name="دجاج كامل 2.0 كيلو",
            item_type="chicken",
            chicken_type="2.0 kg",
            piece_weight=2.0,
            pieces_per_packet=10,
            number_of_packets=3,  # 3 packets = 30 pieces
            unit_price=30.0,
            owner_type="الملك",
            delivery_date=date.today(),
            created_by=user
        )
        
        print(f"Created inventory items:")
        print(f"  - {inventory1.item_name}: {inventory1.number_of_packets} packets")
        print(f"  - {inventory2.item_name}: {inventory2.number_of_packets} packets")
    
    # Test 1: Create a sale
    print("\n=== Test 1: Creating a sale ===")
    with transaction.atomic():
        sale = Sale.objects.create(
            customer_name="عميل تجريبي",
            customer_phone="123456789",
            total_amount=0,
            discount_amount=0,
            tax_amount=0,
            payment_method="cash",
            paid_amount=0,
            status="completed",
            sale_date=date.today(),
            created_by=user
        )
        
        # Add sale items
        item1 = SaleItem.objects.create(
            sale=sale,
            product_name="دجاج كامل 1.5 كيلو",
            quantity=2,  # 2 packets
            unit_price=25.0,
            total_price=50.0,
            weight=3.0,
            unit="قطعة"
        )
        
        item2 = SaleItem.objects.create(
            sale=sale,
            product_name="دجاج كامل 2.0 كيلو",
            quantity=1,  # 1 packet
            unit_price=30.0,
            total_price=30.0,
            weight=2.0,
            unit="قطعة"
        )
        
        # Update total amount
        sale.total_amount = sale.calculate_total_from_items()
        sale.save()
        
        print(f"Created sale: {sale.invoice_number}")
        print(f"  - Item 1: {item1.product_name} - {item1.quantity} packets")
        print(f"  - Item 2: {item2.product_name} - {item2.quantity} packets")
        print(f"  - Total: {sale.total_amount}")
    
    # Check inventory after sale creation
    print("\n=== Inventory after sale creation ===")
    inventory1.refresh_from_db()
    inventory2.refresh_from_db()
    print(f"  - {inventory1.item_name}: {inventory1.number_of_packets} packets (was 5)")
    print(f"  - {inventory2.item_name}: {inventory2.number_of_packets} packets (was 3)")
    
    # Check transactions
    transactions = InventoryTransaction.objects.filter(
        customer_name=sale.customer_name,
        remarks__contains=f"بيع - فاتورة {sale.invoice_number}"
    )
    print(f"  - Created {transactions.count()} inventory transactions")
    
    # Test 2: Update the sale
    print("\n=== Test 2: Updating the sale ===")
    with transaction.atomic():
        # Update sale items
        item1.quantity = 1  # Reduce from 2 to 1 packet
        item1.total_price = 25.0
        item1.save()
        
        item2.quantity = 2  # Increase from 1 to 2 packets
        item2.total_price = 60.0
        item2.save()
        
        # Update total amount
        sale.total_amount = sale.calculate_total_from_items()
        sale.save()
        
        print(f"Updated sale: {sale.invoice_number}")
        print(f"  - Item 1: {item1.product_name} - {item1.quantity} packets (was 2)")
        print(f"  - Item 2: {item2.product_name} - {item2.quantity} packets (was 1)")
        print(f"  - Total: {sale.total_amount}")
    
    # Check inventory after sale update
    print("\n=== Inventory after sale update ===")
    inventory1.refresh_from_db()
    inventory2.refresh_from_db()
    print(f"  - {inventory1.item_name}: {inventory1.number_of_packets} packets (should be 4)")
    print(f"  - {inventory2.item_name}: {inventory2.number_of_packets} packets (should be 1)")
    
    # Check transactions
    transactions = InventoryTransaction.objects.filter(
        customer_name=sale.customer_name,
        remarks__contains=f"بيع - فاتورة {sale.invoice_number}"
    )
    print(f"  - Updated transactions: {transactions.count()}")
    
    # Test 3: Delete the sale
    print("\n=== Test 3: Deleting the sale ===")
    sale.delete()
    
    # Check inventory after sale deletion
    print("\n=== Inventory after sale deletion ===")
    inventory1.refresh_from_db()
    inventory2.refresh_from_db()
    print(f"  - {inventory1.item_name}: {inventory1.number_of_packets} packets (should be 5)")
    print(f"  - {inventory2.item_name}: {inventory2.number_of_packets} packets (should be 3)")
    
    # Check transactions
    transactions = InventoryTransaction.objects.filter(
        customer_name="عميل تجريبي",
        remarks__contains="بيع - فاتورة"
    )
    print(f"  - Remaining transactions: {transactions.count()}")
    
    print("\n=== Test completed ===")

if __name__ == "__main__":
    test_inventory_management()


