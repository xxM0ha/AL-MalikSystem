#!/usr/bin/env python
import os
import sys
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from sales.models import Sale, SaleItem
from django.db import transaction
from decimal import Decimal

def fix_sale_total():
    """Fix sale total amount by recalculating from items"""
    print("Fixing sale total amounts...")
    
    with transaction.atomic():
        sales = Sale.objects.all()
        
        for sale in sales:
            print(f"\nProcessing sale: {sale.invoice_number}")
            
            # Calculate total from items
            total_from_items = sum(item.total_price for item in sale.items.all())
            
            print(f"Current total_amount: {sale.total_amount}")
            print(f"Calculated from items: {total_from_items}")
            
            if sale.total_amount != total_from_items:
                print(f"Updating total_amount: {sale.total_amount} -> {total_from_items}")
                sale.total_amount = total_from_items
                sale.save()
            else:
                print("Total amount is already correct")
        
        print(f"\nProcessed {sales.count()} sales")

if __name__ == '__main__':
    fix_sale_total()
