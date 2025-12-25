from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Sum, Count, Q
from datetime import datetime, timedelta
from .models import InventoryItem, InventoryTransaction, CustomInventoryItem
from .serializers import (
    InventoryItemSerializer, InventoryItemCreateSerializer,
    InventoryTransactionSerializer, CustomInventoryItemSerializer
)


class CustomInventoryItemViewSet(viewsets.ModelViewSet):
    queryset = CustomInventoryItem.objects.filter(is_active=True)
    serializer_class = CustomInventoryItemSerializer
    permission_classes = []  # Temporarily disable authentication for testing
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['is_active']
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'created_date']
    ordering = ['name']
    pagination_class = None  # Disable pagination for custom items

    def perform_create(self, serializer):
        # Get user from request, or use None if not available
        user = getattr(self.request, 'user', None)
        serializer.save(created_by=user)

    def perform_destroy(self, instance):
        """Override destroy to handle custom items with related inventory"""
        try:
            # Try to delete the custom item
            instance.delete()
        except Exception as e:
            # If deletion fails due to foreign key constraints, 
            # set the custom item as inactive instead
            instance.is_active = False
            instance.save()
            print(f"Custom item {instance.name} has related inventory, marked as inactive instead of deleted")

    @action(detail=False, methods=['get'])
    def active(self, request):
        """Get only active custom items"""
        custom_items = CustomInventoryItem.objects.filter(is_active=True)
        serializer = self.get_serializer(custom_items, many=True)
        return Response(serializer.data)


class InventoryItemViewSet(viewsets.ModelViewSet):
    queryset = InventoryItem.objects.filter(is_deleted=False, number_of_packets__gt=0)
    serializer_class = InventoryItemSerializer
    permission_classes = []  # Temporarily disable authentication for testing
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['item_type', 'chicken_type', 'custom_item_name', 'owner_type', 'delivery_date']
    search_fields = ['item_name', 'custom_item_name']
    ordering_fields = ['created_date', 'delivery_date', 'number_of_packets']
    ordering = ['-created_date']

    def get_serializer_class(self):
        if self.action == 'create':
            return InventoryItemCreateSerializer
        return InventoryItemSerializer

    def perform_create(self, serializer):
        # Handle case where user might not be authenticated (for testing)
        user = getattr(self.request, 'user', None)
        if user and user.is_authenticated:
            serializer.save(created_by=user)
        else:
            # For testing, create with a default user
            from django.contrib.auth.models import User
            default_user = User.objects.first()
            serializer.save(created_by=default_user)

    def perform_update(self, serializer):
        serializer.save()

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save()

    def get_queryset(self):
        """Override to handle custom filtering"""
        queryset = super().get_queryset()
        
        # Handle chicken_type filter manually
        chicken_type = self.request.query_params.get('chicken_type')
        print(f"🔍 Chicken type filter: {chicken_type}")
        if chicken_type:
            print(f"🔍 Filtering by chicken_type: {chicken_type}")
            queryset = queryset.filter(chicken_type=chicken_type)
            print(f"🔍 Filtered queryset count: {queryset.count()}")
        
        # Handle date filters
        from_date = self.request.query_params.get('from_date')
        to_date = self.request.query_params.get('to_date')
        print(f"🔍 Date filters - from_date: {from_date}, to_date: {to_date}")
        
        if from_date:
            print(f"🔍 Filtering by from_date: {from_date}")
            queryset = queryset.filter(delivery_date__gte=from_date)
            print(f"🔍 After from_date filter count: {queryset.count()}")
        
        if to_date:
            print(f"🔍 Filtering by to_date: {to_date}")
            queryset = queryset.filter(delivery_date__lte=to_date)
            print(f"🔍 After to_date filter count: {queryset.count()}")
        
        return queryset

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get inventory summary with filtering - excluding sold items"""
        queryset = self.get_queryset()
        
        # Apply date filters
        from_date = request.query_params.get('from_date')
        to_date = request.query_params.get('to_date')
        owner_type = request.query_params.get('owner_type')
        chicken_type = request.query_params.get('chicken_type')
        
        if from_date:
            queryset = queryset.filter(delivery_date__gte=from_date)
        if to_date:
            queryset = queryset.filter(delivery_date__lte=to_date)
        if owner_type and owner_type != 'الكل':
            queryset = queryset.filter(owner_type=owner_type)
        if chicken_type:
            print(f"🔍 Summary filtering by chicken_type: {chicken_type}")
            queryset = queryset.filter(chicken_type=chicken_type)
            print(f"🔍 Summary filtered queryset count: {queryset.count()}")
        
        # Exclude sold items (items with 0 packets or marked as deleted)
        queryset = queryset.filter(
            is_deleted=False,
            number_of_packets__gt=0  # Only include items with remaining packets
        )
        
        # Calculate totals
        from decimal import Decimal
        total_packets = queryset.aggregate(total=Sum('number_of_packets'))['total'] or 0
        
        # Calculate total pieces and weight safely
        total_pieces = 0
        total_weight = Decimal('0')
        for item in queryset:
            try:
                total_pieces += int(item.total_pieces)
                total_weight += Decimal(str(item.total_weight))
            except (AttributeError, TypeError, ValueError):
                # Skip items with invalid data
                continue
        
        # Group by owner type and item name
        summary_data = []
        for item in queryset:
            summary_data.append({
                'total_packets': item.number_of_packets,
                'total_pieces': item.total_pieces,
                'total_weight': item.total_weight,
                'owner_type': item.owner_type,
                'item_name': item.item_name,
            })
        
        # Count unique item types (by item_name)
        unique_item_types = queryset.values('item_name').distinct().count()
        
        return Response({
            'total_items': unique_item_types,
            'total_packets': total_packets,
            'total_pieces': total_pieces,
            'total_weight': float(total_weight),
            'items': summary_data
        })

    @action(detail=False, methods=['get'])
    def owner_types(self, request):
        """Get available owner types"""
        owner_types = InventoryItem.objects.filter(is_deleted=False).values_list('owner_type', flat=True).distinct()
        return Response(list(owner_types))

    @action(detail=False, methods=['get'])
    def chicken_types(self, request):
        """Get available chicken types"""
        chicken_types = InventoryItem.objects.filter(
            is_deleted=False, 
            item_type='chicken'
        ).values_list('chicken_type', flat=True).distinct()
        return Response(list(chicken_types))

    @action(detail=False, methods=['get'])
    def for_sales(self, request):
        """Get inventory items for sales - includes all available items regardless of packets"""
        queryset = InventoryItem.objects.filter(is_deleted=False)
        
        # Apply date filters if provided
        from_date = request.query_params.get('from_date')
        to_date = request.query_params.get('to_date')
        owner_type = request.query_params.get('owner_type')
        
        if from_date:
            queryset = queryset.filter(delivery_date__gte=from_date)
        if to_date:
            queryset = queryset.filter(delivery_date__lte=to_date)
        if owner_type and owner_type != 'الكل':
            queryset = queryset.filter(owner_type=owner_type)
        
        # Include all items that are not deleted, even if they have 0 packets
        # This allows sales to see all available items
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)


class InventoryTransactionViewSet(viewsets.ModelViewSet):
    queryset = InventoryTransaction.objects.all()
    serializer_class = InventoryTransactionSerializer
    permission_classes = []  # Temporarily disable authentication for testing
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['transaction_type', 'inventory_item', 'transaction_date']
    search_fields = ['customer_name', 'remarks']
    ordering_fields = ['transaction_date', 'created_date']
    ordering = ['-transaction_date']

    def perform_create(self, serializer):
        # Handle case where user might not be authenticated (for testing)
        user = getattr(self.request, 'user', None)
        if user and user.is_authenticated:
            serializer.save(created_by=user)
        else:
            # For testing, create with a default user
            from django.contrib.auth.models import User
            default_user = User.objects.first()
            serializer.save(created_by=default_user)

