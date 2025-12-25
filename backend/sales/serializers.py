from rest_framework import serializers
from django.db import transaction
from django.core.exceptions import ValidationError
from .models import Sale, SaleItem
from inventory.models import InventoryItem, InventoryTransaction


class SaleItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = SaleItem
        fields = [
            'id', 'product_name', 'quantity', 'unit_price', 'total_price',
            'weight', 'unit'
        ]


class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True, read_only=True)
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)
    
    class Meta:
        model = Sale
        fields = [
            'id', 'customer_name', 'customer_phone', 'customer_address',
            'total_amount', 'discount_amount', 'tax_amount', 'final_amount',
            'payment_method', 'paid_amount', 'remaining_amount', 'payment_status', 'status',
            'sale_date', 'created_date', 'updated_date', 'remarks',
            'invoice_number', 'created_by', 'created_by_name', 'items'
        ]
        read_only_fields = ['id', 'created_date', 'updated_date', 'created_by', 'invoice_number']


class SaleCreateSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)
    
    class Meta:
        model = Sale
        fields = [
            'customer_name', 'customer_phone', 'customer_address',
            'total_amount', 'discount_amount', 'tax_amount',
            'payment_method', 'paid_amount', 'payment_status', 'status', 'sale_date',
            'remarks', 'items'
        ]
    
    def validate(self, data):
        """Validate the data before processing"""
        items = data.get('items', [])
        
        for item in items:
            # Validate total_price
            if 'total_price' in item:
                total_price = float(item['total_price'])
                if total_price > 9999999.99:  # Max for 10 digits with 2 decimal places
                    raise serializers.ValidationError({
                        'items': f'Total price {total_price} exceeds maximum allowed value'
                    })
            
            # Validate weight
            if 'weight' in item:
                weight = float(item['weight'])
                if weight > 999999.99:  # Max for 8 digits with 2 decimal places
                    raise serializers.ValidationError({
                        'items': f'Weight {weight} exceeds maximum allowed value'
                    })
        
        return data

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        # Get user from context
        user = self.context['request'].user
        
        with transaction.atomic():
            # Clean and round the items data
            cleaned_items_data = []
            total_amount = 0
            
            for item_data in items_data:
                # Round values to appropriate decimal places
                cleaned_item = item_data.copy()
                if 'total_price' in cleaned_item:
                    cleaned_item['total_price'] = round(float(cleaned_item['total_price']), 2)
                    total_amount += cleaned_item['total_price']
                if 'unit_price' in cleaned_item:
                    cleaned_item['unit_price'] = round(float(cleaned_item['unit_price']), 2)
                if 'quantity' in cleaned_item:
                    cleaned_item['quantity'] = round(float(cleaned_item['quantity']), 2)
                if 'weight' in cleaned_item:
                    cleaned_item['weight'] = round(float(cleaned_item['weight']), 2)
                
                cleaned_items_data.append(cleaned_item)
            
            # Round total amount
            total_amount = round(total_amount, 2)
            
            # Create the sale with calculated total_amount
            sale_data = validated_data.copy()
            sale_data['total_amount'] = total_amount
            sale = Sale.objects.create(**sale_data, created_by=user)
            
            # Process each item and update inventory
            for item_data in cleaned_items_data:
                # Create sale item
                sale_item = SaleItem.objects.create(sale=sale, **item_data)
                
                # Find matching inventory item and reduce quantity
                self._reduce_inventory_for_sale_item(sale_item, user)
        
        return sale
    
    def _reduce_inventory_for_sale_item(self, sale_item, user):
        """Reduce inventory based on the sale item"""
        try:
            # Find matching inventory items by product name
            # We'll match by the product name from the sale item
            inventory_items = InventoryItem.objects.filter(
                item_name__icontains=sale_item.product_name,
                is_deleted=False
            ).order_by('delivery_date')  # Use oldest items first (FIFO)
            
            if not inventory_items.exists():
                raise ValidationError(f"لا يوجد مخزون كافي للمنتج: {sale_item.product_name}")
            
            # sale_item.quantity represents the number of cartons/packets being sold
            remaining_packets = sale_item.quantity
            
            for inventory_item in inventory_items:
                if remaining_packets <= 0:
                    break
                
                # Calculate how many packets we can take from this inventory item
                packets_to_take = min(remaining_packets, inventory_item.number_of_packets)
                
                if packets_to_take > 0:
                    # Reduce the inventory by the number of packets
                    inventory_item.number_of_packets -= packets_to_take
                    
                    # Mark as deleted if no packets left
                    if inventory_item.number_of_packets <= 0:
                        inventory_item.is_deleted = True
                    
                    inventory_item.save()
                    
                    # Calculate the total pieces being sold for transaction record
                    if inventory_item.item_type == 'chicken':
                        if inventory_item.chicken_type == 'custom':
                            pieces_per_packet = inventory_item.custom_chicken_count or 10
                        else:
                            pieces_per_packet = 10
                    else:
                        pieces_per_packet = inventory_item.pieces_per_packet or 10
                    
                    total_pieces_sold = packets_to_take * pieces_per_packet
                    
                    # Create inventory transaction record
                    InventoryTransaction.objects.create(
                        inventory_item=inventory_item,
                        transaction_type='out',
                        quantity=total_pieces_sold,
                        price=sale_item.unit_price,
                        transaction_date=sale_item.sale.sale_date,
                        customer_name=sale_item.sale.customer_name,
                        remarks=f"بيع - فاتورة {sale_item.sale.invoice_number}",
                        created_by=user
                    )
                    
                    remaining_packets -= packets_to_take
            
            if remaining_packets > 0:
                raise ValidationError(f"لا يوجد مخزون كافي للمنتج: {sale_item.product_name}. المطلوب: {sale_item.quantity} كارتون، المتوفر: {sale_item.quantity - remaining_packets} كارتون")
                
        except Exception as e:
            raise ValidationError(f"خطأ في تحديث المخزون: {str(e)}")


class SaleUpdateSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)
    
    class Meta:
        model = Sale
        fields = [
            'customer_name', 'customer_phone', 'customer_address',
            'total_amount', 'discount_amount', 'tax_amount',
            'payment_method', 'paid_amount', 'payment_status', 'status', 'sale_date',
            'remarks', 'items'
        ]

    def update(self, instance, validated_data):
        items_data = validated_data.pop('items', [])
        user = self.context['request'].user
        
        with transaction.atomic():
            # If status is being changed to cancelled or refunded, restore inventory
            if 'status' in validated_data and validated_data['status'] in ['cancelled', 'refunded']:
                self._restore_inventory_for_sale(instance, user)
            
            # Update sale fields
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            
            # Handle items update - replace existing items with new ones
            if items_data:
                # First, restore inventory for all existing items
                self._restore_inventory_for_sale(instance, user)
                
                # Delete all existing sale items
                instance.items.all().delete()
                
                # Create new sale items
                for item_data in items_data:
                    sale_item = SaleItem.objects.create(sale=instance, **item_data)
                    # Reduce inventory for new items
                    self._reduce_inventory_for_sale_item(sale_item, user)
                
                # Recalculate total amount from all items
                instance.total_amount = instance.calculate_total_from_items()
            
            # Save the instance to trigger the save method which calculates final_amount and remaining_amount
            instance.save()
        
        return instance
    
    def _calculate_packets_from_pieces(self, inventory_item, pieces):
        """Calculate number of packets from pieces based on inventory item type"""
        if inventory_item.item_type == 'chicken':
            if inventory_item.chicken_type == 'custom':
                pieces_per_packet = inventory_item.custom_chicken_count or 10
            else:
                pieces_per_packet = 10
        else:
            pieces_per_packet = inventory_item.pieces_per_packet or 10
        
        return pieces / pieces_per_packet
    
    def _restore_inventory_for_sale(self, sale, user):
        """Restore inventory when a sale is cancelled or refunded or when updating items"""
        try:
            # Find all inventory transactions for this sale
            transactions = InventoryTransaction.objects.filter(
                customer_name=sale.customer_name,
                remarks__contains=f"بيع - فاتورة {sale.invoice_number}"
            )
            
            for transaction in transactions:
                # Restore the inventory
                inventory_item = transaction.inventory_item
                
                # Calculate how many packets to restore based on the pieces sold
                packets_to_restore = self._calculate_packets_from_pieces(inventory_item, transaction.quantity)
                inventory_item.number_of_packets += packets_to_restore
                inventory_item.is_deleted = False
                inventory_item.save()
                
                # Delete the original transaction (we'll create new ones for the updated sale)
                transaction.delete()
                
        except Exception as e:
            raise ValidationError(f"خطأ في استرداد المخزون: {str(e)}")
    
    def _reduce_inventory_for_sale_item(self, sale_item, user):
        """Reduce inventory based on the sale item"""
        try:
            # Find matching inventory items by product name
            # We'll match by the product name from the sale item
            inventory_items = InventoryItem.objects.filter(
                item_name__icontains=sale_item.product_name,
                is_deleted=False
            ).order_by('delivery_date')  # Use oldest items first (FIFO)
            
            if not inventory_items.exists():
                raise ValidationError(f"لا يوجد مخزون كافي للمنتج: {sale_item.product_name}")
            
            # sale_item.quantity represents the number of cartons/packets being sold
            remaining_packets = sale_item.quantity
            
            for inventory_item in inventory_items:
                if remaining_packets <= 0:
                    break
                
                # Calculate how many packets we can take from this inventory item
                packets_to_take = min(remaining_packets, inventory_item.number_of_packets)
                
                if packets_to_take > 0:
                    # Reduce the inventory by the number of packets
                    inventory_item.number_of_packets -= packets_to_take
                    
                    # Mark as deleted if no packets left
                    if inventory_item.number_of_packets <= 0:
                        inventory_item.is_deleted = True
                    
                    inventory_item.save()
                    
                    # Calculate the total pieces being sold for transaction record
                    if inventory_item.item_type == 'chicken':
                        if inventory_item.chicken_type == 'custom':
                            pieces_per_packet = inventory_item.custom_chicken_count or 10
                        else:
                            pieces_per_packet = 10
                    else:
                        pieces_per_packet = inventory_item.pieces_per_packet or 10
                    
                    total_pieces_sold = packets_to_take * pieces_per_packet
                    
                    # Create inventory transaction record
                    InventoryTransaction.objects.create(
                        inventory_item=inventory_item,
                        transaction_type='out',
                        quantity=total_pieces_sold,
                        price=sale_item.unit_price,
                        transaction_date=sale_item.sale.sale_date,
                        customer_name=sale_item.sale.customer_name,
                        remarks=f"بيع - فاتورة {sale_item.sale.invoice_number}",
                        created_by=user
                    )
                    
                    remaining_packets -= packets_to_take
            
            if remaining_packets > 0:
                raise ValidationError(f"لا يوجد مخزون كافي للمنتج: {sale_item.product_name}. المطلوب: {sale_item.quantity} كارتون، المتوفر: {sale_item.quantity - remaining_packets} كارتون")
                
        except Exception as e:
            raise ValidationError(f"خطأ في تحديث المخزون: {str(e)}")


class SaleSummarySerializer(serializers.Serializer):
    total_sales = serializers.IntegerField()
    total_amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    total_paid = serializers.DecimalField(max_digits=10, decimal_places=2)
    total_remaining = serializers.DecimalField(max_digits=10, decimal_places=2)
    sales_count = serializers.IntegerField()

