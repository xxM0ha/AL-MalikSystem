#!/usr/bin/env python
import os
import sys
import django
from decimal import Decimal

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from sales.models import Sale, SaleItem
from inventory.models import InventoryItem
from django.contrib.auth.models import User
from datetime import date

def test_inventory_reduction():
    """Test that inventory is properly reduced when sales are made"""
    try:
        # Get a user for testing
        user = User.objects.first()
        if not user:
            print("No users found in database. Please create a user first.")
            return False
        
        # Create a test inventory item
        inventory_item = InventoryItem.objects.create(
            item_name='أجنحة دجاج 900 غرام',
            item_type='chicken',
            chicken_type='أجنحة دجاج 900 غرام',
            piece_weight=Decimal('0.9'),
            pieces_per_packet=10,
            number_of_packets=5,  # 5 cartons
            unit_price=Decimal('4500'),
            owner_type='الملك',
            delivery_date=date.today(),
            created_by=user
        )
        
        print(f"✅ Created inventory item: {inventory_item.item_name}")
        print(f"   Initial packets: {inventory_item.number_of_packets}")
        
        # Create a test sale
        sale = Sale.objects.create(
            customer_name='Test Customer',
            customer_phone='123456789',
            sale_date=date.today(),
            total_amount=Decimal('45000'),  # 10 packets * 4500
            discount_amount=Decimal('0'),
            tax_amount=Decimal('0'),
            payment_method='cash',
            paid_amount=Decimal('45000'),
            status='completed',
            created_by=user
        )
        
        print(f"✅ Created sale: {sale.invoice_number}")
        
        # Create a sale item for 2 cartons
        sale_item = SaleItem.objects.create(
            sale=sale,
            product_name='أجنحة دجاج 900 غرام',
            quantity=Decimal('2'),  # 2 cartons
            unit_price=Decimal('4500'),
            total_price=Decimal('90000'),  # 2 * 4500 * 10 pieces
            weight=Decimal('18'),  # 2 * 0.9 * 10
            unit='كارتون'
        )
        
        print(f"✅ Created sale item: {sale_item.quantity} cartons")
        
        # Manually reduce inventory (simulating the sale process)
        from sales.serializers import SaleCreateSerializer
        serializer = SaleCreateSerializer()
        
        # Refresh inventory item from database
        inventory_item.refresh_from_db()
        print(f"   Packets before reduction: {inventory_item.number_of_packets}")
        
        # Simulate inventory reduction
        serializer._reduce_inventory_for_sale_item(sale_item, user)
        
        # Refresh inventory item from database
        inventory_item.refresh_from_db()
        print(f"   Packets after reduction: {inventory_item.number_of_packets}")
        
        # Check if reduction worked correctly
        expected_packets = 5 - 2  # Initial - sold
        if inventory_item.number_of_packets == expected_packets:
            print(f"✅ Inventory reduction successful! Expected: {expected_packets}, Actual: {inventory_item.number_of_packets}")
        else:
            print(f"❌ Inventory reduction failed! Expected: {expected_packets}, Actual: {inventory_item.number_of_packets}")
            return False
        
        # Clean up
        sale.delete()
        inventory_item.delete()
        
        print("✅ All tests passed!")
        return True
        
    except Exception as e:
        print(f"❌ Test failed: {e}")
        return False

if __name__ == '__main__':
    test_inventory_reduction()
