from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Sum, Count, Q
from datetime import datetime, timedelta
from .models import Sale, SaleItem
from .serializers import (
    SaleSerializer, SaleCreateSerializer, SaleUpdateSerializer,
    SaleSummarySerializer
)


class SaleViewSet(viewsets.ModelViewSet):
    queryset = Sale.objects.all()
    serializer_class = SaleSerializer
    permission_classes = []  # Temporarily disable authentication for testing
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'payment_method', 'sale_date']
    search_fields = ['customer_name', 'customer_phone', 'invoice_number']
    ordering_fields = ['sale_date', 'created_date', 'final_amount']
    ordering = ['-sale_date']

    def get_serializer_class(self):
        if self.action == 'create':
            return SaleCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return SaleUpdateSerializer
        return SaleSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        
        # Apply filters
        status = self.request.query_params.get('status')
        payment_method = self.request.query_params.get('payment_method')
        payment_status = self.request.query_params.get('payment_status')
        search = self.request.query_params.get('search')
        from_date = self.request.query_params.get('from_date')
        to_date = self.request.query_params.get('to_date')
        
        if status:
            queryset = queryset.filter(status=status)
        if payment_method:
            queryset = queryset.filter(payment_method=payment_method)
        if payment_status:
            if payment_status == 'paid':
                queryset = queryset.filter(paid_amount__gt=0, remaining_amount=0)
            elif payment_status == 'unpaid':
                queryset = queryset.filter(paid_amount=0)
            elif payment_status == 'partial':
                queryset = queryset.filter(paid_amount__gt=0, remaining_amount__gt=0)
        if search:
            queryset = queryset.filter(
                Q(customer_name__icontains=search) |
                Q(invoice_number__icontains=search)
            )
        if from_date:
            queryset = queryset.filter(sale_date__gte=from_date)
        if to_date:
            queryset = queryset.filter(sale_date__lte=to_date)
        
        return queryset

    def perform_create(self, serializer):
        serializer.save()

    def perform_update(self, serializer):
        serializer.save()
    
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

    def perform_destroy(self, instance):
        """Handle sale deletion and restore inventory"""
        from django.db import transaction
        from inventory.models import InventoryTransaction
        
        with transaction.atomic():
            # Find all inventory transactions for this sale and restore inventory
            transactions = InventoryTransaction.objects.filter(
                customer_name=instance.customer_name,
                remarks__contains=f"بيع - فاتورة {instance.invoice_number}"
            )
            
            for transaction in transactions:
                # Restore the inventory
                inventory_item = transaction.inventory_item
                
                # Calculate how many packets to restore based on the pieces sold
                packets_to_restore = self._calculate_packets_from_pieces(inventory_item, transaction.quantity)
                inventory_item.number_of_packets += packets_to_restore
                inventory_item.is_deleted = False
                inventory_item.save()
                
                # Delete the transaction record
                transaction.delete()
            
            # Delete the sale
            instance.delete()

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get sales summary with filtering - only count paid sales"""
        queryset = self.get_queryset()
        
        # Apply date filters
        from_date = request.query_params.get('from_date')
        to_date = request.query_params.get('to_date')
        status_filter = request.query_params.get('status')
        
        if from_date:
            queryset = queryset.filter(sale_date__gte=from_date)
        if to_date:
            queryset = queryset.filter(sale_date__lte=to_date)
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        # Calculate totals for all sales
        total_count = queryset.count()
        total_sales = queryset.aggregate(total=Sum('final_amount'))['total'] or 0
        total_paid = queryset.aggregate(total=Sum('paid_amount'))['total'] or 0
        total_remaining = queryset.aggregate(total=Sum('remaining_amount'))['total'] or 0
        
        # Calculate paid sales only (where paid_amount > 0)
        paid_queryset = queryset.filter(paid_amount__gt=0)
        paid_sales = paid_queryset.aggregate(total=Sum('final_amount'))['total'] or 0
        paid_count = paid_queryset.count()
        
        # Calculate today's paid sales
        today = datetime.now().date()
        today_paid_sales = paid_queryset.filter(sale_date=today).aggregate(total=Sum('final_amount'))['total'] or 0
        
        # Calculate monthly paid sales
        month_start = today.replace(day=1)
        monthly_paid_sales = paid_queryset.filter(sale_date__gte=month_start).aggregate(total=Sum('final_amount'))['total'] or 0
        
        return Response({
            'total_sales': paid_sales,  # Only paid sales
            'total_count': paid_count,  # Only paid sales count
            'today_sales': today_paid_sales,  # Only today's paid sales
            'monthly_sales': monthly_paid_sales,  # Only monthly paid sales
            'total_paid': total_paid,
            'total_remaining': total_remaining,
            'all_sales_total': total_sales,  # All sales including unpaid
            'all_sales_count': total_count   # All sales count including unpaid
        })

    @action(detail=False, methods=['get'])
    def daily_sales(self, request):
        """Get daily paid sales for the last 30 days"""
        end_date = datetime.now().date()
        start_date = end_date - timedelta(days=30)
        
        sales = Sale.objects.filter(
            sale_date__range=[start_date, end_date],
            status='completed',
            paid_amount__gt=0  # Only paid sales
        ).values('sale_date').annotate(
            total_amount=Sum('final_amount'),
            sales_count=Count('id')
        ).order_by('sale_date')
        
        return Response(sales)

    @action(detail=False, methods=['get'])
    def payment_methods(self, request):
        """Get paid sales by payment method"""
        payment_methods = Sale.objects.filter(
            paid_amount__gt=0  # Only paid sales
        ).values('payment_method').annotate(
            total_amount=Sum('final_amount'),
            sales_count=Count('id')
        )
    
    @action(detail=False, methods=['post'])
    def check_inventory(self, request):
        """Check inventory availability for sale items"""
        from inventory.models import InventoryItem
        
        items = request.data.get('items', [])
        sale_id = request.data.get('sale_id')  # Optional sale ID for updates
        availability = {}
        
        # If this is an update (sale_id provided), get current sale items to exclude them
        current_sale_items = {}
        if sale_id:
            try:
                sale = Sale.objects.get(id=sale_id)
                for item in sale.items.all():
                    current_sale_items[item.product_name] = current_sale_items.get(item.product_name, 0) + item.quantity
            except Sale.DoesNotExist:
                pass
        
        for item in items:
            product_name = item.get('product_name', '')
            requested_packets = float(item.get('quantity', 0))  # quantity represents cartons/packets
            
            # Find matching inventory items
            inventory_items = InventoryItem.objects.filter(
                item_name__icontains=product_name,
                is_deleted=False
            )
            
            # Calculate total available packets
            total_available_packets = sum(item.number_of_packets for item in inventory_items)
            
            # If this is an update, add back the current sale items to available inventory
            if sale_id and product_name in current_sale_items:
                total_available_packets += current_sale_items[product_name]
            
            available = total_available_packets >= requested_packets
            
            availability[product_name] = {
                'available': available,
                'requested': requested_packets,
                'total_available': total_available_packets,
                'shortage': max(0, requested_packets - total_available_packets),
                'current_sale_quantity': current_sale_items.get(product_name, 0) if sale_id else 0
            }
        
        return Response({
            'availability': availability,
            'all_available': all(item['available'] for item in availability.values())
        })
        
        return Response(payment_methods)

