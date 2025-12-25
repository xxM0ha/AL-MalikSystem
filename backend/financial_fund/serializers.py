from rest_framework import serializers
from .models import FinancialTransaction
from sales.models import Sale
from expenses.models import Expense
from decimal import Decimal


class FinancialTransactionSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    
    class Meta:
        model = FinancialTransaction
        fields = [
            'id', 'type', 'amount', 'date', 'notes', 
            'created_by', 'created_by_name', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_by', 'created_at', 'updated_at']
    
    def create(self, validated_data):
        validated_data['created_by'] = self.context['request'].user
        return super().create(validated_data)


class FinancialSummarySerializer(serializers.Serializer):
    current_balance = serializers.DecimalField(max_digits=15, decimal_places=2)
    total_sales = serializers.DecimalField(max_digits=15, decimal_places=2)
    total_expenses = serializers.DecimalField(max_digits=15, decimal_places=2)
    total_manual_deposits = serializers.DecimalField(max_digits=15, decimal_places=2)
    total_manual_withdrawals = serializers.DecimalField(max_digits=15, decimal_places=2)
    
    def calculate_financial_summary(self):
        """Calculate financial summary from all transactions"""
        # Get all transactions
        transactions = FinancialTransaction.objects.all()
        
        # Calculate deposits and withdrawals
        total_deposits = sum(
            t.amount for t in transactions.filter(type='إيداع')
        )
        total_withdrawals = sum(
            t.amount for t in transactions.filter(type='سحب')
        )
        
        # Get paid sales - only count sales where paid_amount > 0
        total_sales = sum(
            sale.paid_amount for sale in Sale.objects.filter(paid_amount__gt=0)
        )
        
        # Get all expenses
        total_expenses = sum(
            expense.amount for expense in Expense.objects.all()
        )
        
        # Calculate current balance: Input Money + Paid Sales - Expenses
        current_balance = total_deposits + total_sales - total_expenses
        
        return {
            'current_balance': current_balance,
            'total_sales': total_sales,
            'total_expenses': total_expenses,
            'total_deposits': total_deposits,
            'total_withdrawals': total_withdrawals,
        }

