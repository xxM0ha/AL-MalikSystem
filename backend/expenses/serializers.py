from rest_framework import serializers
from .models import Expense, ExpenseCategory


class ExpenseCategorySerializer(serializers.ModelSerializer):
    expense_count = serializers.SerializerMethodField()
    
    class Meta:
        model = ExpenseCategory
        fields = ['id', 'name', 'description', 'is_active', 'created_date', 'expense_count']
        read_only_fields = ['id', 'created_date', 'expense_count']
    
    def get_expense_count(self, obj):
        return obj.expense_set.count()


class ExpenseSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)
    
    class Meta:
        model = Expense
        fields = [
            'id', 'description', 'category', 'category_name', 'amount', 
            'expense_date', 'remarks', 'receipt_number',
            'created_date', 'updated_date', 'created_by', 'created_by_name'
        ]
        read_only_fields = ['id', 'created_date', 'updated_date', 'created_by']


class ExpenseCreateSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(write_only=True, required=False)
    
    class Meta:
        model = Expense
        fields = [
            'description', 'category', 'category_name', 'amount', 'expense_date',
            'remarks', 'receipt_number'
        ]

    def validate(self, attrs):
        # Handle flexible category creation
        category_name = attrs.pop('category_name', None)
        category = attrs.get('category')
        
        print(f"🔍 Validation - category: {category}, category_name: {category_name}")
        
        if not category and not category_name:
            raise serializers.ValidationError("يجب تحديد فئة المصروف أو إدخال اسم فئة جديد")
        
        if category_name and (not category or category is None):
            print(f"🔍 Creating new category: {category_name}")
            # Create new category if it doesn't exist
            category, created = ExpenseCategory.objects.get_or_create(
                name=category_name,
                defaults={
                    'description': f'فئة مصروفات: {category_name}',
                    'created_by': self.context['request'].user
                }
            )
            print(f"🔍 Category created/found: {category.id} - {category.name}")
            attrs['category'] = category
        
        print(f"🔍 Final attrs: {attrs}")
        return attrs


class ExpenseSummarySerializer(serializers.Serializer):
    total_amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    expenses_count = serializers.IntegerField()
    category_totals = serializers.ListField()

