#!/usr/bin/env python
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from inventory.models import InventoryItem

def fix_inventory_data():
    print("Checking inventory data...")
    
    # Get all inventory items
    all_items = InventoryItem.objects.all()
    print(f"Total inventory items: {all_items.count()}")
    
    # Check deleted items
    deleted_items = InventoryItem.objects.filter(is_deleted=True)
    print(f"Deleted items: {deleted_items.count()}")
    
    # Check active items
    active_items = InventoryItem.objects.filter(is_deleted=False)
    print(f"Active items: {active_items.count()}")
    
    if active_items.count() == 0 and all_items.count() > 0:
        print("Found items but they are marked as deleted. Fixing...")
        
        # Mark all items as not deleted
        InventoryItem.objects.all().update(is_deleted=False)
        
        print("Fixed! All items are now active.")
        
        # Show some sample data
        sample_items = InventoryItem.objects.all()[:5]
        for item in sample_items:
            print(f"- {item.item_name}: {item.number_of_packets} packets")
    else:
        print("Inventory data looks good!")
        
        # Show some sample data
        sample_items = active_items[:5]
        for item in sample_items:
            print(f"- {item.item_name}: {item.number_of_packets} packets")

if __name__ == '__main__':
    fix_inventory_data()
