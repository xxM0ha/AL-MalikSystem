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

def fix_sale_totals_correct():
    """Fix sales totals with correct calculation"""
    print("Fixing sales totals with correct calculation...")
    
    with transaction.atomic():
        sales = Sale.objects.all()
        
        for sale in sales:
            print(f"\nProcessing sale: {sale.invoice_number}")
            total_correct = Decimal('0')
            
            for item in sale.items.all():
                # Parse the product name to get weight
                # Product name format: "0.8 kg" or "1.0 kg"
                try:
                    weight_str = item.product_name.split()[0]  # Get "0.8" from "0.8 kg"
                    weight_per_packet = float(weight_str)
                    
                    # Calculate correct total: quantity * weight_per_packet * unit_price
                    correct_item_total = Decimal(str(float(item.quantity) * weight_per_packet * float(item.unit_price)))
                    
                    print(f"  Item: {item.product_name}")
                    print(f"    Quantity: {item.quantity}")
                    print(f"    Weight per packet: {weight_per_packet} kg")
                    print(f"    Price per kilo: {item.unit_price}")
                    print(f"    Current total: {item.total_price}")
                    print(f"    Correct total: {correct_item_total}")
                    
                    # Update the item's total_price
                    item.total_price = correct_item_total
                    item.save()
                    
                    total_correct += correct_item_total
                    
                except (ValueError, IndexError) as e:
                    print(f"  Error parsing item {item.product_name}: {e}")
                    # Keep the existing total if we can't parse
                    total_correct += item.total_price
            
            # Update the sale's total_amount
            print(f"  Sale total: {sale.total_amount} -> {total_correct}")
            sale.total_amount = total_correct
            sale.save()
            
        print(f"\nFixed {sales.count()} sales")

if __name__ == '__main__':
    fix_sale_totals_correct()
