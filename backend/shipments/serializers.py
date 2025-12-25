from rest_framework import serializers
from .models import ChickenShipment


class FlexibleDateField(serializers.DateField):
    """Custom date field that handles empty strings and various date formats"""
    
    def to_internal_value(self, value):
        if value == '' or value is None or value == 'null':
            return None
        
        if isinstance(value, str):
            from datetime import datetime
            # Try different date formats
            for fmt in ['%Y-%m-%d', '%d/%m/%Y', '%m/%d/%Y', '%Y/%m/%d']:
                try:
                    return datetime.strptime(value, fmt).date()
                except ValueError:
                    continue
        
        # If we get here, try the parent's validation
        return super().to_internal_value(value)


class ChickenShipmentSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)
    # Use custom date fields that handle empty strings
    actual_delivery_date = FlexibleDateField(required=False, allow_null=True)
    date = FlexibleDateField(required=False, allow_null=True)
    shipment_date = FlexibleDateField(required=False, allow_null=True)
    expected_delivery_date = FlexibleDateField(required=False, allow_null=True)
    
    class Meta:
        model = ChickenShipment
        fields = [
            'id', 'supplier_name', 'supplier_phone', 'supplier_address',
            'total_amount',
            'driver_name', 'vehicle_id', 'total_weight', 'number_of_chickens',
            'damage_losses', 'price_per_kg', 'transportation_price',
            'net_weight', 'average_weight', 'paid_amount', 'payment_status',
            'shipment_date', 'expected_delivery_date', 'actual_delivery_date',
            'date', 'remarks', 'invoice_number', 'created_date',
            'updated_date', 'created_by', 'created_by_name'
        ]
        read_only_fields = ['id', 'created_date', 'updated_date', 'created_by', 'total_amount']
    
    def validate_average_weight(self, value):
        # Round average_weight to 2 decimal places to match the database field
        if value is not None:
            return round(float(value), 2)
        return value


class ChickenShipmentCreateSerializer(serializers.ModelSerializer):
    # Use custom date fields that handle empty strings
    actual_delivery_date = FlexibleDateField(required=False, allow_null=True)
    date = FlexibleDateField(required=False, allow_null=True)
    shipment_date = FlexibleDateField(required=False, allow_null=True)
    expected_delivery_date = FlexibleDateField(required=False, allow_null=True)
    
    class Meta:
        model = ChickenShipment
        fields = [
            'supplier_name', 'supplier_phone', 'supplier_address',
            'total_amount',
            'driver_name', 'vehicle_id', 'total_weight', 'number_of_chickens',
            'damage_losses', 'price_per_kg', 'transportation_price',
            'net_weight', 'average_weight', 'paid_amount', 'payment_status',
            'shipment_date', 'expected_delivery_date', 'actual_delivery_date',
            'date', 'remarks', 'invoice_number'
        ]
    
    def validate_supplier_phone(self, value):
        # Allow empty string to be converted to None
        if value == '':
            return None
        return value
    
    def validate_supplier_name(self, value):
        # Allow empty string to be converted to None
        if value == '':
            return None
        return value
    
    def validate_driver_name(self, value):
        # Allow empty string to be converted to None
        if value == '':
            return None
        return value
    
    def validate_vehicle_id(self, value):
        # Allow empty string to be converted to None
        if value == '':
            return None
        return value
    
    def validate_invoice_number(self, value):
        # Allow empty string to be converted to None
        if value == '':
            return None
        return value
    
    def validate_remarks(self, value):
        # Allow empty string to be converted to None
        if value == '':
            return None
        return value
    
    def validate_shipment_date(self, value):
        # If shipment_date is not provided, use the current date
        if value is None:
            from datetime import date
            return date.today()
        return value
    
    def validate_expected_delivery_date(self, value):
        # If expected_delivery_date is not provided, use shipment_date or current date
        if value is None:
            shipment_date = self.initial_data.get('shipment_date')
            if shipment_date:
                return shipment_date
            from datetime import date
            return date.today()
        return value
    
    def validate_average_weight(self, value):
        # Round average_weight to 2 decimal places to match the database field
        if value is not None:
            return round(float(value), 2)
        return value


class ShipmentSummarySerializer(serializers.Serializer):
    total_shipments = serializers.IntegerField()
    total_quantity = serializers.IntegerField()
    total_amount = serializers.DecimalField(max_digits=10, decimal_places=2)

