from rest_framework import serializers
from .models import InventoryItem, InventoryTransaction, CustomInventoryItem


class CustomInventoryItemSerializer(serializers.ModelSerializer):
    inventory_count = serializers.SerializerMethodField()

    class Meta:
        model = CustomInventoryItem
        fields = ['id', 'name', 'description', 'piece_weight', 'pieces_per_packet', 'is_active', 'created_date', 'inventory_count']
        read_only_fields = ['id', 'created_date', 'inventory_count']

    def get_inventory_count(self, obj):
        # Count inventory items that use this custom item name
        return InventoryItem.objects.filter(
            custom_item_name=obj.name,
            is_deleted=False
        ).count()


class InventoryItemSerializer(serializers.ModelSerializer):
    total_pieces = serializers.ReadOnlyField()
    total_weight = serializers.ReadOnlyField()

    created_by_name = serializers.CharField(source='created_by.username', read_only=True)
    
    class Meta:
        model = InventoryItem
        fields = [
            'id', 'item_name', 'item_type', 'chicken_type', 'custom_item_name',
            'piece_weight', 'pieces_per_packet', 'custom_weight', 'custom_chicken_count',
            'number_of_packets', 'unit_price', 'owner_type', 'delivery_date',
            'created_date', 'updated_date', 'is_deleted', 'created_by', 'created_by_name',
            'total_pieces', 'total_weight'
        ]
        read_only_fields = ['id', 'created_date', 'updated_date', 'created_by']


class InventoryItemCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryItem
        fields = [
            'item_name', 'item_type', 'chicken_type', 'custom_item_name',
            'piece_weight', 'pieces_per_packet', 'custom_weight', 'custom_chicken_count',
            'number_of_packets', 'unit_price', 'owner_type', 'delivery_date'
        ]

    def validate(self, attrs):
        # Handle frontend data mapping
        item_type = attrs.get('item_type')
        
        # Map frontend item_type values to backend values
        if item_type == 'دجاج كامل':
            attrs['item_type'] = 'chicken'
        elif item_type == 'منتج مخصص':
            attrs['item_type'] = 'custom'
        
        # Handle chicken type mapping
        chicken_type = attrs.get('chicken_type')
        if chicken_type == 'أخرى - وزن مخصص':
            attrs['chicken_type'] = 'custom'
        
        # Set delivery_date if not provided (use created_date if sent)
        if 'delivery_date' not in attrs and 'created_date' in attrs:
            attrs['delivery_date'] = attrs['created_date']
        
        # Ensure delivery_date is a proper date object
        if 'delivery_date' in attrs and isinstance(attrs['delivery_date'], str):
            from datetime import datetime
            try:
                attrs['delivery_date'] = datetime.strptime(attrs['delivery_date'], '%Y-%m-%d').date()
            except ValueError:
                raise serializers.ValidationError("تاريخ التسليم غير صحيح")
        
        # Handle quantity mapping (frontend sends 'quantity', backend expects 'number_of_packets')
        if 'quantity' in attrs and 'number_of_packets' not in attrs:
            attrs['number_of_packets'] = attrs['quantity']
        
        # Validate based on item type
        if attrs['item_type'] == 'chicken':
            if not attrs.get('chicken_type'):
                raise serializers.ValidationError("نوع الدجاج مطلوب للمنتجات من نوع دجاج")
            
            if attrs.get('chicken_type') == 'custom':
                if not attrs.get('custom_weight'):
                    raise serializers.ValidationError("الوزن المخصص مطلوب للدجاج المخصص")
                if not attrs.get('custom_chicken_count'):
                    raise serializers.ValidationError("عدد الدجاج في الكرتون مطلوب للدجاج المخصص")
        else:
            if not attrs.get('custom_item_name'):
                raise serializers.ValidationError("اسم المنتج المخصص مطلوب")
            if not attrs.get('piece_weight'):
                raise serializers.ValidationError("وزن القطعة مطلوب للمنتجات المخصصة")
            if not attrs.get('pieces_per_packet'):
                raise serializers.ValidationError("عدد القطع في الكرتون مطلوب للمنتجات المخصصة")
        
        return attrs


class InventoryTransactionSerializer(serializers.ModelSerializer):
    inventory_item_name = serializers.CharField(source='inventory_item.item_name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)
    
    class Meta:
        model = InventoryTransaction
        fields = [
            'id', 'inventory_item', 'inventory_item_name', 'transaction_type',
            'quantity', 'price', 'transaction_date', 'customer_name', 'remarks',
            'created_date', 'created_by', 'created_by_name'
        ]
        read_only_fields = ['id', 'created_date', 'created_by']


class InventorySummarySerializer(serializers.Serializer):
    total_packets = serializers.IntegerField()
    total_pieces = serializers.IntegerField()
    total_weight = serializers.DecimalField(max_digits=10, decimal_places=2)
    owner_type = serializers.CharField()
    item_name = serializers.CharField()

