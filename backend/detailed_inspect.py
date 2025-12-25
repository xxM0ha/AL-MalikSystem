#!/usr/bin/env python
import os
import sys
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from sales.models import Sale, SaleItem
from decimal import Decimal

def detailed_inspect():
    """Detailed inspection of sales data"""
    print("=== DETAILED SALES INSPECTION ===\n")
    
    sales = Sale.objects.all()
    
    for sale in sales:
        print(f"SALE: {sale.invoice_number}")
        print(f"Customer: {sale.customer_name}")
        print(f"Stored Total Amount: {sale.total_amount}")
        print(f"Items count: {sale.items.count()}")
        print("\n--- ITEMS ---")
        
        total_calculated = Decimal('0')
        
        for i, item in enumerate(sale.items.all(), 1):
            print(f"\nItem {i}:")
            print(f"  Product Name: '{item.product_name}'")
            print(f"  Quantity: {item.quantity}")
            print(f"  Unit Price: {item.unit_price}")
            print(f"  Stored Total Price: {item.total_price}")
            print(f"  Weight: {item.weight}")
            
            # Parse weight from product name
            try:
                weight_str = item.product_name.split()[0]
                weight_per_packet = float(weight_str)
                print(f"  Parsed Weight per packet: {weight_per_packet} kg")
                
                # Calculate what it should be
                correct_total = Decimal(str(float(item.quantity) * weight_per_packet * float(item.unit_price)))
                print(f"  Correct Total (qty × weight × price): {correct_total}")
                print(f"  Difference: {item.total_price - correct_total}")
                
                total_calculated += correct_total
                
            except (ValueError, IndexError) as e:
                print(f"  Error parsing weight: {e}")
                total_calculated += item.total_price
        
        print(f"\n--- SUMMARY ---")
        print(f"Stored Sale Total: {sale.total_amount}")
        print(f"Calculated Total: {total_calculated}")
        print(f"Difference: {sale.total_amount - total_calculated}")
        print("=" * 50)

if __name__ == '__main__':
    detailed_inspect()
