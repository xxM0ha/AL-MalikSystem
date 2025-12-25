#!/usr/bin/env python
"""
Test script to verify average_weight validation fix
"""
import os
import sys
import django

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from shipments.serializers import ChickenShipmentCreateSerializer
from django.contrib.auth.models import User
from datetime import date

def test_average_weight_validation():
    """Test that average_weight is properly rounded"""
    
    # Get or create a test user
    user, created = User.objects.get_or_create(
        username='test_user',
        defaults={'email': 'test@example.com'}
    )
    
    print("=== Testing Average Weight Validation ===")
    
    # Test data with a long decimal average_weight
    test_data = {
        'supplier_name': 'فارس',
        'supplier_phone': '',
        'supplier_address': '',
        'number_of_chickens': '5100',
        'total_amount': 19487900,
        'driver_name': 'عبد',
        'vehicle_id': 'مم',
        'total_weight': '8603',
        'damage_losses': '130',
        'price_per_kg': '2300',
        'transportation_price': '755000',
        'net_weight': 8473,
        'average_weight': 1.6868627450980391,  # This has too many decimal places
        'paid_amount': 0,
        'payment_status': 'غير مدفوع',
        'shipment_date': '2025-08-26',
        'expected_delivery_date': '',
        'actual_delivery_date': '',
        'remarks': '',
        'invoice_number': ''
    }
    
    print(f"Original average_weight: {test_data['average_weight']}")
    print(f"Original average_weight type: {type(test_data['average_weight'])}")
    print(f"Original average_weight length: {len(str(test_data['average_weight']))}")
    
    # Create serializer instance
    serializer = ChickenShipmentCreateSerializer(data=test_data)
    
    if serializer.is_valid():
        print("✅ Serializer is valid!")
        validated_data = serializer.validated_data
        print(f"Validated average_weight: {validated_data.get('average_weight')}")
        print(f"Validated average_weight type: {type(validated_data.get('average_weight'))}")
        print(f"Validated average_weight length: {len(str(validated_data.get('average_weight')))}")
        
        # Check if it's properly rounded to 2 decimal places
        avg_weight = validated_data.get('average_weight')
        if avg_weight is not None:
            rounded_value = round(float(avg_weight), 2)
            print(f"Expected rounded value: {rounded_value}")
            print(f"Values match: {avg_weight == rounded_value}")
    else:
        print("❌ Serializer is invalid!")
        print(f"Errors: {serializer.errors}")
    
    print("\n=== Test completed ===")

if __name__ == "__main__":
    test_average_weight_validation()









