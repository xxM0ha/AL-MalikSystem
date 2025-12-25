from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Sum, Count, Q
from datetime import datetime, timedelta
from .models import Expense, ExpenseCategory
from .serializers import (
    ExpenseSerializer, ExpenseCreateSerializer, ExpenseSummarySerializer,
    ExpenseCategorySerializer
)


class ExpenseCategoryViewSet(viewsets.ModelViewSet):
    queryset = ExpenseCategory.objects.filter(is_active=True)
    serializer_class = ExpenseCategorySerializer
    permission_classes = []  # Temporarily disable authentication for testing
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['is_active']
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'created_date']
    ordering = ['name']
    pagination_class = None  # Disable pagination for categories

    def perform_create(self, serializer):
        # Get user from request, or use None if not available
        user = getattr(self.request, 'user', None)
        serializer.save(created_by=user)

    def perform_destroy(self, instance):
        """Override destroy to handle categories with related expenses"""
        try:
            # Try to delete the category
            instance.delete()
        except Exception as e:
            # If deletion fails due to foreign key constraints, 
            # set the category as inactive instead
            instance.is_active = False
            instance.save()
            print(f"Category {instance.name} has related expenses, marked as inactive instead of deleted")

    @action(detail=False, methods=['get'])
    def active(self, request):
        """Get only active categories"""
        categories = ExpenseCategory.objects.filter(is_active=True)
        serializer = self.get_serializer(categories, many=True)
        return Response(serializer.data)


class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.filter(is_deleted=False)
    serializer_class = ExpenseSerializer
    permission_classes = []  # Temporarily disable authentication for testing
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'expense_date']
    search_fields = ['description', 'remarks', 'supplier_name']
    ordering_fields = ['expense_date', 'created_date', 'amount']
    ordering = ['-expense_date']

    def get_serializer_context(self):
        context = super().get_serializer_context()
        # Ensure request is available in context for serializer
        context['request'] = self.request
        return context

    def get_serializer_class(self):
        if self.action == 'create':
            return ExpenseCreateSerializer
        return ExpenseSerializer

    def perform_create(self, serializer):
        # Get user from request, or use None if not available
        user = getattr(self.request, 'user', None)
        
        # Save the expense
        expense = serializer.save(created_by=user)
        
        print(f"✅ Expense created successfully: {expense.id} - {expense.description}")
        return expense

    def perform_update(self, serializer):
        serializer.save()

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save()

    def get_queryset(self):
        queryset = super().get_queryset()
        
        # Category filter
        category = self.request.query_params.get('category')
        if category:
            queryset = queryset.filter(category_id=category)
        
        # Date filters
        expense_date = self.request.query_params.get('expense_date')
        if expense_date:
            queryset = queryset.filter(expense_date=expense_date)
        
        from_date = self.request.query_params.get('from_date')
        if from_date:
            queryset = queryset.filter(expense_date__gte=from_date)
        
        to_date = self.request.query_params.get('to_date')
        if to_date:
            queryset = queryset.filter(expense_date__lte=to_date)
        
        # Amount filters
        min_amount = self.request.query_params.get('min_amount')
        if min_amount:
            queryset = queryset.filter(amount__gte=min_amount)
        
        max_amount = self.request.query_params.get('max_amount')
        if max_amount:
            queryset = queryset.filter(amount__lte=max_amount)
        
        # Search filter
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(description__icontains=search) |
                Q(remarks__icontains=search) |
                Q(supplier_name__icontains=search)
            )
        
        # Receipt number filter
        receipt_number = self.request.query_params.get('receipt_number')
        if receipt_number:
            queryset = queryset.filter(receipt_number__icontains=receipt_number)
        
        # Created by filter
        created_by = self.request.query_params.get('created_by')
        if created_by:
            queryset = queryset.filter(created_by__username__icontains=created_by)
        
        return queryset

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get expense summary"""
        # Use the filtered queryset from get_queryset method
        queryset = self.get_queryset()
        
        total_amount = queryset.aggregate(total=Sum('amount'))['total'] or 0
        expenses_count = queryset.count()
        
        # Get category totals
        category_totals = queryset.values('category__name').annotate(
            total=Sum('amount'),
            count=Count('id')
        ).order_by('-total')
        
        return Response({
            'total_amount': total_amount,
            'expenses_count': expenses_count,
            'category_totals': list(category_totals)
        })

    @action(detail=False, methods=['get'])
    def categories(self, request):
        """Get available expense categories"""
        categories = ExpenseCategory.objects.filter(is_active=True).values('id', 'name')
        return Response(list(categories))

    @action(detail=False, methods=['get'])
    def monthly_expenses(self, request):
        """Get monthly expenses for the last 12 months"""
        end_date = datetime.now().date()
        start_date = end_date - timedelta(days=365)
        
        expenses = Expense.objects.filter(
            expense_date__range=[start_date, end_date],
            is_deleted=False
        ).extra(
            select={'month': "EXTRACT(month FROM expense_date)", 'year': "EXTRACT(year FROM expense_date)"}
        ).values('month', 'year').annotate(
            total_amount=Sum('amount'),
            expenses_count=Count('id')
        ).order_by('year', 'month')
        
        return Response(expenses)

