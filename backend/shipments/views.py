from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Sum, Count
from datetime import datetime, timedelta
from .models import ChickenShipment
from .serializers import (
    ChickenShipmentSerializer, ChickenShipmentCreateSerializer,
    ShipmentSummarySerializer
)


class ChickenShipmentViewSet(viewsets.ModelViewSet):
    queryset = ChickenShipment.objects.all()
    serializer_class = ChickenShipmentSerializer
    permission_classes = []  # Temporarily disable authentication for testing
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['supplier_name', 'shipment_date']
    search_fields = ['supplier_name', 'invoice_number']
    ordering_fields = ['shipment_date', 'created_date', 'total_amount']
    ordering = ['shipment_date']

    def get_serializer_class(self):
        if self.action == 'create':
            return ChickenShipmentCreateSerializer
        return ChickenShipmentSerializer

    def perform_create(self, serializer):
        # Handle anonymous users when authentication is disabled
        if self.request.user.is_authenticated:
            serializer.save(created_by=self.request.user)
        else:
            # Get the first available user or create a default one
            from django.contrib.auth.models import User
            default_user = User.objects.first()
            if default_user:
                serializer.save(created_by=default_user)
            else:
                # Create a default user if none exists
                default_user = User.objects.create_user(
                    username='admin',
                    email='admin@example.com',
                    password='admin123'
                )
                serializer.save(created_by=default_user)

    def perform_update(self, serializer):
        serializer.save()

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get shipments summary with filtering"""
        queryset = self.get_queryset()
        
        # Apply date filters
        from_date = request.query_params.get('from_date')
        to_date = request.query_params.get('to_date')
        
        if from_date:
            queryset = queryset.filter(shipment_date__gte=from_date)
        if to_date:
            queryset = queryset.filter(shipment_date__lte=to_date)
        
        # Calculate totals
        total_shipments = queryset.count()
        total_quantity = queryset.aggregate(total=Sum('number_of_chickens'))['total'] or 0
        
        # Calculate paid and unpaid amounts
        paid_shipments = queryset.filter(payment_status__in=['مدفوع', 'مدفوع بالكامل'])
        unpaid_shipments = queryset.filter(payment_status='غير مدفوع')
        partial_shipments = queryset.filter(payment_status='مدفوع جزئياً')
        
        total_paid_amount = paid_shipments.aggregate(total=Sum('total_amount'))['total'] or 0
        total_unpaid_amount = (unpaid_shipments.aggregate(total=Sum('total_amount'))['total'] or 0) + \
                             (partial_shipments.aggregate(total=Sum('total_amount'))['total'] or 0)
        
        # Debug logging
        print(f"🔍 Total shipments: {total_shipments}")
        print(f"🔍 Paid shipments count: {paid_shipments.count()}")
        print(f"🔍 Unpaid shipments count: {unpaid_shipments.count()}")
        print(f"🔍 Partial shipments count: {partial_shipments.count()}")
        print(f"🔍 Total paid amount: {total_paid_amount}")
        print(f"🔍 Total unpaid amount: {total_unpaid_amount}")
        
        return Response({
            'total_shipments': total_shipments,
            'total_quantity': total_quantity,
            'total_paid_amount': total_paid_amount,
            'total_unpaid_amount': total_unpaid_amount
        })

    @action(detail=False, methods=['get'])
    def suppliers(self, request):
        """Get unique suppliers"""
        suppliers = ChickenShipment.objects.values_list('supplier_name', flat=True).distinct()
        return Response(list(suppliers))

