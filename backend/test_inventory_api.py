#!/usr/bin/env python
import os
import sys
import django
import requests
import json

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

def test_inventory_api():
    print("Testing Inventory API...")
    
    # Test the inventory items endpoint
    url = "http://localhost:8000/api/inventory/items/"
    
    try:
        response = requests.get(url)
        print(f"Status Code: {response.status_code}")
        print(f"Response Headers: {dict(response.headers)}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"Response Data: {json.dumps(data, indent=2, ensure_ascii=False)}")
            
            if 'results' in data:
                print(f"Number of items: {len(data['results'])}")
                for item in data['results'][:3]:  # Show first 3 items
                    print(f"- {item.get('item_name', 'N/A')}: {item.get('number_of_packets', 0)} packets")
            else:
                print("No 'results' key in response")
        else:
            print(f"Error response: {response.text}")
            
    except Exception as e:
        print(f"Error testing API: {e}")
    
    # Also test the summary endpoint
    print("\nTesting Inventory Summary API...")
    summary_url = "http://localhost:8000/api/inventory/items/summary/"
    
    try:
        response = requests.get(summary_url)
        print(f"Summary Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"Summary Data: {json.dumps(data, indent=2, ensure_ascii=False)}")
        else:
            print(f"Summary Error: {response.text}")
            
    except Exception as e:
        print(f"Error testing summary API: {e}")

if __name__ == '__main__':
    test_inventory_api()
