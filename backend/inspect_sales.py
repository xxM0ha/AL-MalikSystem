#!/usr/bin/env python
import os
import sys
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from sales.models import Sale, SaleItem

def inspect_sales():
    """Inspect sales data to see what's happening"""
    print("Inspecting sales data...")
    
    sales = Sale.objects.all()
    print(f"Total sales: {sales.count()}")
    
    for sale in sales:
        print(f"\nSale: {sale.invoice_number}")
        print(f"Customer: {sale.customer_name}")
        print(f"Total Amount: {sale.total_amount}")
        print(f"Final Amount: {sale.final_amount}")
        print(f"Items count: {sale.items.count()}")
        
        # Show each item
        for item in sale.items.all():
            print(f"  - {item.product_name}: {item.quantity} x {item.unit_price} = {item.total_price}")
        
        # Calculate what the total should be
        calculated_total = sale.calculate_total_from_items()
        print(f"Calculated total from items: {calculated_total}")
        print(f"Difference: {sale.total_amount - calculated_total}")

if __name__ == '__main__':
    inspect_sales()

