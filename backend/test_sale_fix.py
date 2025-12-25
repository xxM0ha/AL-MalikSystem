#!/usr/bin/env python
import os
import sys
import django
from decimal import Decimal

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from sales.models import Sale, SaleItem
from django.contrib.auth.models import User

def test_sale_creation():
    """Test that sale creation works without TypeError"""
    try:
        # Get a user for testing
        user = User.objects.first()
        if not user:
            print("No users found in database. Please create a user first.")
            return False
        
        # Test data
        sale_data = {
            'customer_name': 'Test Customer',
            'customer_phone': '123456789',
            'sale_date': '2024-01-01',
            'total_amount': Decimal('100.00'),
            'discount_amount': Decimal('0.00'),
            'tax_amount': Decimal('0.00'),
            'payment_method': 'cash',
            'paid_amount': Decimal('100.00'),
            'status': 'completed',
            'created_by': user
        }
        
        # Create sale
        sale = Sale.objects.create(**sale_data)
        print(f"✅ Sale created successfully: {sale.invoice_number}")
        
        # Test with None total_amount (should not raise error)
        sale2_data = sale_data.copy()
        sale2_data['customer_name'] = 'Test Customer 2'
        sale2_data['total_amount'] = None
        
        sale2 = Sale.objects.create(**sale2_data)
        print(f"✅ Sale with None total_amount created successfully: {sale2.invoice_number}")
        
        # Clean up
        sale.delete()
        sale2.delete()
        
        print("✅ All tests passed!")
        return True
        
    except Exception as e:
        print(f"❌ Test failed: {e}")
        return False

if __name__ == '__main__':
    test_sale_creation()
