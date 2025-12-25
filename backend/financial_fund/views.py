from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum
from django.utils import timezone
from datetime import datetime, timedelta

from .models import FinancialTransaction
from .serializers import FinancialTransactionSerializer, FinancialSummarySerializer
from sales.models import Sale
from expenses.models import Expense


class FinancialTransactionViewSet(viewsets.ModelViewSet):
    queryset = FinancialTransaction.objects.all()
    serializer_class = FinancialTransactionSerializer
    permission_classes = []  # Temporarily disable authentication for testing
    
    def get_queryset(self):
        queryset = FinancialTransaction.objects.all()
        
        # Filter by transaction type
        transaction_type = self.request.query_params.get('type', None)
        if transaction_type:
            queryset = queryset.filter(type=transaction_type)
        
        # Filter by date range
        date_from = self.request.query_params.get('date_from', None)
        date_to = self.request.query_params.get('date_to', None)
        
        if date_from:
            queryset = queryset.filter(date__gte=date_from)
        if date_to:
            queryset = queryset.filter(date__lte=date_to)
        
        # Search by notes
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(notes__icontains=search)
        
        return queryset.order_by('-date')
    
    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get financial summary data - matches C# logic exactly"""
        try:
            # Get total paid sales from Sales table (C#: SUM(PaidAmount) FROM Sales WHERE IsDeleted = 0)
            # Note: Sale model doesn't have is_deleted field, so we get all sales
            total_sales = Sale.objects.aggregate(total=Sum('paid_amount'))['total'] or 0
            print(f"🔍 Total Sales: {total_sales}")
            
            # Get total expenses from Expenses table (C#: SUM(Amount) FROM Expenses WHERE IsDeleted = 0)
            total_expenses = Expense.objects.filter(
                is_deleted=False
            ).aggregate(total=Sum('amount'))['total'] or 0
            print(f"🔍 Total Expenses: {total_expenses}")
            
            # Get manual deposits (C#: SUM(Amount) FROM FinancialTransactions WHERE Type = 'إيداع' AND IsDeleted = 0)
            # Note: FinancialTransaction model doesn't have is_deleted field, so we get all deposits
            total_manual_deposits = FinancialTransaction.objects.filter(
                type='إيداع'
            ).aggregate(total=Sum('amount'))['total'] or 0
            print(f"🔍 Total Manual Deposits: {total_manual_deposits}")
            
            # Get manual withdrawals (C#: SUM(Amount) FROM FinancialTransactions WHERE Type = 'سحب' AND IsDeleted = 0)
            # Note: FinancialTransaction model doesn't have is_deleted field, so we get all withdrawals
            total_manual_withdrawals = FinancialTransaction.objects.filter(
                type='سحب'
            ).aggregate(total=Sum('amount'))['total'] or 0
            print(f"🔍 Total Manual Withdrawals: {total_manual_withdrawals}")
            
            # Calculate current balance: Input Money + Paid Sales - Expenses
            current_balance = total_manual_deposits + total_sales - total_expenses
            print(f"🔍 Current Balance: {current_balance}")
            
            summary_data = {
                'current_balance': current_balance,
                'total_sales': total_sales,
                'total_expenses': total_expenses,
                'total_manual_deposits': total_manual_deposits,
                'total_manual_withdrawals': total_manual_withdrawals,
            }
            
            print(f"🔍 Summary Data: {summary_data}")
            
            serializer = FinancialSummarySerializer(summary_data)
            return Response(serializer.data)
            
        except Exception as e:
            print(f"❌ Error in financial fund summary: {e}")
            return Response(
                {'error': str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get'])
    def monthly_summary(self, request):
        """Get monthly financial summary"""
        try:
            # Get current month
            now = timezone.now()
            start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            end_of_month = start_of_month.replace(month=start_of_month.month + 1) - timedelta(days=1)
            
            # Monthly deposits and withdrawals
            monthly_deposits = FinancialTransaction.objects.filter(
                type='إيداع',
                date__range=[start_of_month, end_of_month]
            ).aggregate(total=Sum('amount'))['total'] or 0
            
            monthly_withdrawals = FinancialTransaction.objects.filter(
                type='سحب',
                date__range=[start_of_month, end_of_month]
            ).aggregate(total=Sum('amount'))['total'] or 0
            
            # Monthly sales and expenses
            monthly_sales = Sale.objects.filter(
                payment_status='مدفوع',
                sale_date__range=[start_of_month.date(), end_of_month.date()]
            ).aggregate(total=Sum('paid_amount'))['total'] or 0
            
            monthly_expenses = Expense.objects.filter(
                date__range=[start_of_month.date(), end_of_month.date()]
            ).aggregate(total=Sum('amount'))['total'] or 0
            
            return Response({
                'month': now.strftime('%Y-%m'),
                'deposits': monthly_deposits,
                'withdrawals': monthly_withdrawals,
                'sales': monthly_sales,
                'expenses': monthly_expenses,
                'net_income': monthly_sales + monthly_deposits - monthly_expenses - monthly_withdrawals
            })
            
        except Exception as e:
            return Response(
                {'error': str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
