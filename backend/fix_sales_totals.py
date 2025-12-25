#!/usr/bin/env python
import os
import sys
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from sales.models import Sale, SaleItem
from django.db import transaction

def fix_sales_totals():
    """Fix sales totals by recalculating from sale items"""
    print("Starting to fix sales totals...")
    
    with transaction.atomic():
        sales = Sale.objects.all()
        fixed_count = 0
        
        for sale in sales:
            # Calculate correct total from items
            correct_total = sale.calculate_total_from_items()
            
            # Check if the total needs to be updated
            if sale.total_amount != correct_total:
                print(f"Fixing sale {sale.invoice_number}: {sale.total_amount} -> {correct_total}")
                sale.total_amount = correct_total
                sale.save()
                fixed_count += 1
            else:
                print(f"Sale {sale.invoice_number} already has correct total: {sale.total_amount}")
        
        print(f"\nFixed {fixed_count} sales out of {sales.count()} total sales")

if __name__ == '__main__':
    fix_sales_totals()
