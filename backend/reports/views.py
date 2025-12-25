from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from django.db.models import Sum, Count, Q
from django.db import connection
from datetime import datetime, timedelta, time, date
from django.utils import timezone
from inventory.models import InventoryItem
from sales.models import Sale, SaleItem
from expenses.models import Expense
from shipments.models import ChickenShipment


@api_view(['GET'])
@permission_classes([AllowAny])
def test_connection(request):
    """Simple test endpoint to verify backend is working"""
    return Response({
        'message': 'Backend is working!',
        'timestamp': timezone.now().isoformat(),
        'status': 'success'
    })


@api_view(['GET'])
@permission_classes([AllowAny])  # Temporarily disable authentication for testing
def dashboard_summary(request):
    """Get dashboard summary statistics"""
    try:
        today = timezone.now().date()
        start_of_month = today.replace(day=1)
        start_of_year = today.replace(month=1, day=1)
        
        # Previous month for comparison
        if start_of_month.month == 1:
            prev_month_start = start_of_month.replace(year=start_of_month.year - 1, month=12)
        else:
            prev_month_start = start_of_month.replace(month=start_of_month.month - 1)
        
        prev_month_end = start_of_month - timedelta(days=1)
        
        # Inventory summary
        inventory_items = InventoryItem.objects.filter(is_deleted=False)
        total_inventory_packets = inventory_items.aggregate(total=Sum('number_of_packets'))['total'] or 0
        
        # Calculate total pieces and weight safely
        total_inventory_pieces = 0
        total_inventory_weight = 0
        for item in inventory_items:
            try:
                total_inventory_pieces += item.total_pieces
                total_inventory_weight += float(item.total_weight)
            except (AttributeError, TypeError, ValueError):
                # Skip items with invalid data
                continue
        
        # Previous month inventory
        prev_month_inventory = InventoryItem.objects.filter(
            is_deleted=False,
            created_date__gte=prev_month_start,
            created_date__lte=prev_month_end
        ).aggregate(total=Sum('number_of_packets'))['total'] or 0
        
        # Calculate inventory change
        inventory_change = 0
        inventory_change_type = 'neutral'
        if prev_month_inventory > 0:
            inventory_change = ((total_inventory_packets - prev_month_inventory) / prev_month_inventory) * 100
            inventory_change_type = 'positive' if inventory_change > 0 else 'negative'
        
        # Sales summary - only count paid sales
        sales = Sale.objects.filter(status='completed')
        paid_sales = sales.filter(paid_amount__gt=0)  # Only paid sales
        monthly_sales = paid_sales.filter(sale_date__gte=start_of_month)
        yearly_sales = paid_sales.filter(sale_date__gte=start_of_year)
        
        total_sales_amount = paid_sales.aggregate(total=Sum('final_amount'))['total'] or 0
        monthly_sales_amount = monthly_sales.aggregate(total=Sum('final_amount'))['total'] or 0
        yearly_sales_amount = yearly_sales.aggregate(total=Sum('final_amount'))['total'] or 0
        
        # Previous month sales
        prev_month_sales = paid_sales.filter(
            sale_date__gte=prev_month_start,
            sale_date__lte=prev_month_end
        ).aggregate(total=Sum('final_amount'))['total'] or 0
        
        # Calculate sales changes
        monthly_sales_change = 0
        monthly_sales_change_type = 'neutral'
        if prev_month_sales > 0:
            monthly_sales_change = ((monthly_sales_amount - prev_month_sales) / prev_month_sales) * 100
            monthly_sales_change_type = 'positive' if monthly_sales_change > 0 else 'negative'
        
        total_sales_change = 0
        total_sales_change_type = 'neutral'
        # For total sales change, compare with previous year (only paid sales)
        prev_year_sales = paid_sales.filter(
            sale_date__gte=start_of_year - timedelta(days=365),
            sale_date__lt=start_of_year
        ).count()
        current_year_sales = paid_sales.count()
        if prev_year_sales > 0:
            total_sales_change = ((current_year_sales - prev_year_sales) / prev_year_sales) * 100
            total_sales_change_type = 'positive' if total_sales_change > 0 else 'negative'
        
        # Expenses summary
        expenses = Expense.objects.filter(is_deleted=False)
        monthly_expenses = expenses.filter(expense_date__gte=start_of_month)
        yearly_expenses = expenses.filter(expense_date__gte=start_of_year)
        
        total_expenses_amount = expenses.aggregate(total=Sum('amount'))['total'] or 0
        monthly_expenses_amount = monthly_expenses.aggregate(total=Sum('amount'))['total'] or 0
        yearly_expenses_amount = yearly_expenses.aggregate(total=Sum('amount'))['total'] or 0
        
        # Previous month expenses
        prev_month_expenses = expenses.filter(
            expense_date__gte=prev_month_start,
            expense_date__lte=prev_month_end
        ).aggregate(total=Sum('amount'))['total'] or 0
        
        # Calculate expenses change
        monthly_expenses_change = 0
        monthly_expenses_change_type = 'neutral'
        if prev_month_expenses > 0:
            monthly_expenses_change = ((monthly_expenses_amount - prev_month_expenses) / prev_month_expenses) * 100
            monthly_expenses_change_type = 'positive' if monthly_expenses_change < 0 else 'negative'  # Lower expenses is positive
        
        # Shipments summary
        shipments = ChickenShipment.objects.all()
        total_shipments = shipments.count()
        
        # Previous month shipments
        prev_month_shipments = shipments.filter(
            expected_delivery_date__gte=prev_month_start,
            expected_delivery_date__lte=prev_month_end
        ).count()
        
        # Calculate shipments change
        shipments_change = total_shipments - prev_month_shipments
        shipments_change_type = 'neutral'
        if shipments_change != 0:
            shipments_change_type = 'positive' if shipments_change > 0 else 'negative'
        
        # Profit calculations
        total_profit = total_sales_amount - total_expenses_amount
        monthly_profit = monthly_sales_amount - monthly_expenses_amount
        yearly_profit = yearly_sales_amount - yearly_expenses_amount
        
        # Previous month profit
        prev_month_profit = prev_month_sales - prev_month_expenses
        
        # Calculate profit change
        monthly_profit_change = 0
        monthly_profit_change_type = 'neutral'
        if prev_month_profit != 0:
            monthly_profit_change = ((monthly_profit - prev_month_profit) / abs(prev_month_profit)) * 100
            monthly_profit_change_type = 'positive' if monthly_profit_change > 0 else 'negative'
        
        return Response({
            'inventory': {
                'total_packets': total_inventory_packets,
                'total_pieces': total_inventory_pieces,
                'total_weight': total_inventory_weight,
                'change_percentage': f"{inventory_change:+.1f}%",
                'change_type': inventory_change_type,
            },
            'sales': {
                'total_amount': total_sales_amount,
                'monthly_amount': monthly_sales_amount,
                'yearly_amount': yearly_sales_amount,
                'total_count': sales.count(),
                'monthly_change_percentage': f"{monthly_sales_change:+.1f}%",
                'monthly_change_type': monthly_sales_change_type,
                'total_change_percentage': f"{total_sales_change:+.1f}%",
                'total_change_type': total_sales_change_type,
            },
            'expenses': {
                'total_amount': total_expenses_amount,
                'monthly_amount': monthly_expenses_amount,
                'yearly_amount': yearly_expenses_amount,
                'total_count': expenses.count(),
                'monthly_change_percentage': f"{monthly_expenses_change:+.1f}%",
                'monthly_change_type': monthly_expenses_change_type,
            },
            'shipments': {
                'total_count': total_shipments,
                'pending_change': f"{shipments_change:+d}",
                'pending_change_type': shipments_change_type,
            },
            'profit': {
                'total': total_profit,
                'monthly': monthly_profit,
                'yearly': yearly_profit,
                'monthly_change_percentage': f"{monthly_profit_change:+.1f}%",
                'monthly_change_type': monthly_profit_change_type,
            }
        })
    except Exception as e:
        return Response({
            'error': str(e),
            'message': 'Error occurred while fetching dashboard data'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([AllowAny])  # Temporarily allow unauthenticated access for testing
def recent_activity(request):
    """Get recent activity for dashboard"""
    activities = []
    
    # Get recent inventory items
    recent_inventory = InventoryItem.objects.filter(
        is_deleted=False
    ).order_by('-created_date')[:5]
    
    for item in recent_inventory:
        time_diff = timezone.now() - item.created_date
        if time_diff.days > 0:
            time_ago = f"منذ {time_diff.days} يوم"
        elif time_diff.seconds > 3600:
            hours = time_diff.seconds // 3600
            time_ago = f"منذ {hours} ساعة"
        else:
            minutes = time_diff.seconds // 60
            time_ago = f"منذ {minutes} دقيقة"
        
        activities.append({
            'type': 'inventory',
            'description': f"تم إضافة {item.number_of_packets} كرتون {item.item_name} للمخزون",
            'time_ago': time_ago,
            'timestamp': item.created_date
        })
    
    # Get recent sales
    recent_sales = Sale.objects.filter(
        status='completed'
    ).order_by('-sale_date')[:5]
    
    for sale in recent_sales:
        time_diff = timezone.now().date() - sale.sale_date
        if time_diff.days > 0:
            time_ago = f"منذ {time_diff.days} يوم"
        else:
            time_ago = "اليوم"
        
        activities.append({
            'type': 'sale',
            'description': f"تم تسجيل بيع بقيمة {sale.final_amount:,} دينار عراقي",
            'time_ago': time_ago,
            'timestamp': sale.sale_date
        })
    
    # Get recent expenses
    recent_expenses = Expense.objects.filter(
        is_deleted=False
    ).order_by('-expense_date')[:5]
    
    for expense in recent_expenses:
        time_diff = timezone.now().date() - expense.expense_date
        if time_diff.days > 0:
            time_ago = f"منذ {time_diff.days} يوم"
        else:
            time_ago = "اليوم"
        
        activities.append({
            'type': 'expense',
            'description': f"تم إضافة مصروف {expense.category.name}: {expense.amount:,} دينار عراقي",
            'time_ago': time_ago,
            'timestamp': expense.expense_date
        })
    
    # Sort all activities by timestamp and take the most recent 10
    # Convert all timestamps to timezone-aware datetime for consistent sorting
    for activity in activities:
        if isinstance(activity['timestamp'], date) and not isinstance(activity['timestamp'], datetime):
            # Convert date to timezone-aware datetime at midnight
            activity['timestamp'] = timezone.make_aware(datetime.combine(activity['timestamp'], time.min))
        elif isinstance(activity['timestamp'], datetime) and timezone.is_naive(activity['timestamp']):
            # Make naive datetime timezone-aware
            activity['timestamp'] = timezone.make_aware(activity['timestamp'])
    
    activities.sort(key=lambda x: x['timestamp'], reverse=True)
    return Response(activities[:10])


@api_view(['GET'])
@permission_classes([AllowAny])  # Temporarily disable authentication for testing
def inventory_report(request):
    """Generate inventory report"""
    from_date = request.query_params.get('from_date')
    to_date = request.query_params.get('to_date')
    owner_type = request.query_params.get('owner_type')
    
    print(f"🔍 Inventory Report - From: {from_date}, To: {to_date}")
    
    queryset = InventoryItem.objects.filter(is_deleted=False)
    
    print(f"🔍 Initial inventory count: {queryset.count()}")
    
    if from_date:
        queryset = queryset.filter(created_date__gte=from_date)
        print(f"🔍 After from_date filter: {queryset.count()}")
    if to_date:
        queryset = queryset.filter(created_date__lte=to_date)
        print(f"🔍 After to_date filter: {queryset.count()}")
    if owner_type and owner_type != 'الكل':
        queryset = queryset.filter(owner_type=owner_type)
        print(f"🔍 After owner_type filter: {queryset.count()}")
    
    # Get inventory items data
    items_data = []
    total_items = 0
    total_weight = 0
    total_value = 0
    categories_count = 0
    seen_categories = set()
    
    for item in queryset:
        # Calculate total value (packets * unit price)
        item_value = item.number_of_packets * (item.unit_price or 0)
        
        items_data.append({
            'item_name': item.item_name,
            'item_type': 'chicken' if hasattr(item, 'chicken_type') else 'custom',
            'chicken_type': getattr(item, 'chicken_type', None),
            'custom_item_name': getattr(item, 'custom_item_name', None),
            'owner_type': item.owner_type,
            'number_of_packets': item.number_of_packets,
            'total_pieces': item.total_pieces,
            'total_weight': item.total_weight,
            'unit_price': item.unit_price or 0,
            'delivery_date': item.created_date,
            'created_date': item.created_date,
        })
        
        # Update totals
        total_items += item.total_pieces
        if item.total_weight:
            total_weight += float(item.total_weight)
        total_value += item_value
        
        # Count unique categories (item types)
        category_key = f"{item.item_name}_{item.owner_type}"
        if category_key not in seen_categories:
            seen_categories.add(category_key)
            categories_count += 1
    
    print(f"🔍 Total items: {total_items}")
    print(f"🔍 Total weight: {total_weight}")
    print(f"🔍 Total value: {total_value}")
    print(f"🔍 Categories count: {categories_count}")
    
    return Response({
        'items': items_data,
        'totalItems': total_items,
        'totalWeight': total_weight,
        'totalValue': total_value,
        'categoriesCount': categories_count,
        'filters': {
            'from_date': from_date,
            'to_date': to_date,
            'owner_type': owner_type,
        }
    })


@api_view(['GET'])
@permission_classes([AllowAny])  # Temporarily disable authentication for testing
def sales_report(request):
    """Generate sales report"""
    from_date = request.query_params.get('from_date')
    to_date = request.query_params.get('to_date')
    payment_method = request.query_params.get('payment_method')
    
    print(f"🔍 Sales Report - From: {from_date}, To: {to_date}")
    
    queryset = Sale.objects.filter(status='completed')
    
    print(f"🔍 Initial sales count: {queryset.count()}")
    
    if from_date:
        queryset = queryset.filter(sale_date__gte=from_date)
        print(f"🔍 After from_date filter: {queryset.count()}")
    if to_date:
        queryset = queryset.filter(sale_date__lte=to_date)
        print(f"🔍 After to_date filter: {queryset.count()}")
    if payment_method:
        queryset = queryset.filter(payment_method=payment_method)
    
    # Get sales data
    sales_data = []
    for sale in queryset:
        sales_data.append({
            'invoice_number': sale.invoice_number,
            'customer_name': sale.customer_name,
            'total_amount': sale.final_amount,
            'paid_amount': sale.paid_amount,
            'remaining_amount': sale.remaining_amount,
            'payment_method': sale.get_payment_method_display(),
            'sale_date': sale.sale_date,
            'items_count': sale.items.count(),
        })
    
    # Get summary - only count paid sales for total_amount
    paid_queryset = queryset.filter(paid_amount__gt=0)
    total_amount = paid_queryset.aggregate(total=Sum('final_amount'))['total'] or 0
    total_paid = queryset.aggregate(total=Sum('paid_amount'))['total'] or 0
    total_remaining = queryset.aggregate(total=Sum('remaining_amount'))['total'] or 0
    
    print(f"🔍 Paid sales count: {paid_queryset.count()}")
    print(f"🔍 Total amount (paid only): {total_amount}")
    print(f"🔍 Total paid: {total_paid}")
    
    return Response({
        'sales_data': sales_data,
        'summary': {
            'total_amount': total_amount,  # Only paid sales
            'total_paid': total_paid,
            'total_remaining': total_remaining,
            'sales_count': paid_queryset.count(),  # Only paid sales count
        },
        'filters': {
            'from_date': from_date,
            'to_date': to_date,
            'payment_method': payment_method,
        }
    })


@api_view(['GET'])
@permission_classes([AllowAny])  # Temporarily disable authentication for testing
def expenses_report(request):
    """Generate expenses report"""
    from_date = request.query_params.get('from_date')
    to_date = request.query_params.get('to_date')
    category = request.query_params.get('category')
    
    print(f"🔍 Expenses Report - From: {from_date}, To: {to_date}")
    
    queryset = Expense.objects.filter(is_deleted=False)
    
    print(f"🔍 Initial expenses count: {queryset.count()}")
    
    if from_date:
        queryset = queryset.filter(expense_date__gte=from_date)
        print(f"🔍 After from_date filter: {queryset.count()}")
    if to_date:
        queryset = queryset.filter(expense_date__lte=to_date)
        print(f"🔍 After to_date filter: {queryset.count()}")
    if category:
        queryset = queryset.filter(category=category)
        print(f"🔍 After category filter: {queryset.count()}")
    
    # Get expenses data
    expenses_data = []
    for expense in queryset:
        expenses_data.append({
            'description': expense.description,
            'category': expense.category.name,
            'amount': expense.amount,
            'expense_date': expense.expense_date,
            'receipt_number': expense.receipt_number or '',
            'remarks': expense.remarks or '',
        })
    
    # Get category summary
    category_summary = queryset.values('category__name').annotate(
        total=Sum('amount'),
        count=Count('id')
    ).order_by('-total')
    
    total_amount = queryset.aggregate(total=Sum('amount'))['total'] or 0
    
    return Response({
        'expenses_data': expenses_data,
        'category_summary': list(category_summary),
        'summary': {
            'total_amount': total_amount,
            'expenses_count': queryset.count(),
        },
        'filters': {
            'from_date': from_date,
            'to_date': to_date,
            'category': category,
        }
    })


@api_view(['GET'])
@permission_classes([AllowAny])  # Temporarily disable authentication for testing
def purchases_report(request):
    """Generate purchases/shipments report"""
    from_date = request.query_params.get('from_date')
    to_date = request.query_params.get('to_date')
    
    print(f"🔍 Purchases Report - From: {from_date}, To: {to_date}")
    
    queryset = ChickenShipment.objects.all()
    
    print(f"🔍 Initial shipments count: {queryset.count()}")
    
    if from_date:
        queryset = queryset.filter(shipment_date__gte=from_date)
        print(f"🔍 After from_date filter: {queryset.count()}")
    if to_date:
        queryset = queryset.filter(shipment_date__lte=to_date)
        print(f"🔍 After to_date filter: {queryset.count()}")
    
    # Get shipments data
    shipments_data = []
    for shipment in queryset:
        shipments_data.append({
            'supplier_name': shipment.supplier_name,
            'total_amount': shipment.total_amount,
            'paid_amount': shipment.paid_amount,
            'payment_status': shipment.payment_status,
            'shipment_date': shipment.shipment_date,
            'number_of_chickens': shipment.number_of_chickens,
            'total_weight': shipment.total_weight,
        })
    
    # Calculate totals
    total_purchases = queryset.aggregate(total=Sum('total_amount'))['total'] or 0
    total_paid = queryset.aggregate(total=Sum('paid_amount'))['total'] or 0
    total_weight = queryset.aggregate(total=Sum('total_weight'))['total'] or 0
    total_shipments = queryset.count()
    
    print(f"🔍 Total purchases: {total_purchases}")
    print(f"🔍 Total paid: {total_paid}")
    print(f"🔍 Total weight: {total_weight}")
    print(f"🔍 Total shipments: {total_shipments}")
    
    return Response({
        'shipments_data': shipments_data,
        'summary': {
            'totalPurchases': total_purchases,
            'totalPaid': total_paid,
            'totalWeight': total_weight,
            'totalShipments': total_shipments,
        },
        'filters': {
            'from_date': from_date,
            'to_date': to_date,
        }
    })


@api_view(['GET'])
@permission_classes([AllowAny])  # Temporarily disable authentication for testing
def financial_summary_report(request):
    """Generate financial summary report"""
    from_date = request.query_params.get('from_date')
    to_date = request.query_params.get('to_date')
    
    # Get paid sales
    sales_queryset = Sale.objects.filter(status='completed', paid_amount__gt=0)
    if from_date:
        sales_queryset = sales_queryset.filter(sale_date__gte=from_date)
    if to_date:
        sales_queryset = sales_queryset.filter(sale_date__lte=to_date)
    
    total_sales = sales_queryset.aggregate(total=Sum('paid_amount'))['total'] or 0
    
    # Get expenses
    expenses_queryset = Expense.objects.filter(is_deleted=False)
    if from_date:
        expenses_queryset = expenses_queryset.filter(expense_date__gte=from_date)
    if to_date:
        expenses_queryset = expenses_queryset.filter(expense_date__lte=to_date)
    
    total_expenses = expenses_queryset.aggregate(total=Sum('amount'))['total'] or 0
    
    # Get financial transactions
    from financial_fund.models import FinancialTransaction
    transactions_queryset = FinancialTransaction.objects.all()
    if from_date:
        transactions_queryset = transactions_queryset.filter(transaction_date__gte=from_date)
    if to_date:
        transactions_queryset = transactions_queryset.filter(transaction_date__lte=to_date)
    
    total_deposits = transactions_queryset.filter(type='إيداع').aggregate(total=Sum('amount'))['total'] or 0
    total_withdrawals = transactions_queryset.filter(type='سحب').aggregate(total=Sum('amount'))['total'] or 0
    
    # Calculate current balance
    current_balance = total_deposits + total_sales - total_expenses - total_withdrawals
    
    return Response({
        'summary': {
            'totalSales': total_sales,
            'totalExpenses': total_expenses,
            'totalDeposits': total_deposits,
            'totalWithdrawals': total_withdrawals,
            'currentBalance': current_balance,
        },
        'filters': {
            'from_date': from_date,
            'to_date': to_date,
        }
    })


@api_view(['GET'])
@permission_classes([AllowAny])  # Temporarily disable authentication for testing
def profit_loss_report(request):
    """Generate profit and loss report"""
    from_date = request.query_params.get('from_date')
    to_date = request.query_params.get('to_date')
    
    print(f"🔍 Profit/Loss Report - From: {from_date}, To: {to_date}")
    print(f"🔍 From date type: {type(from_date)}, To date type: {type(to_date)}")
    
    # Convert string dates to date objects if they exist
    if from_date:
        try:
            from_date = datetime.strptime(from_date, '%Y-%m-%d').date()
            print(f"🔍 Parsed from_date: {from_date}")
        except ValueError as e:
            print(f"🔍 Error parsing from_date: {e}")
            from_date = None
    
    if to_date:
        try:
            to_date = datetime.strptime(to_date, '%Y-%m-%d').date()
            print(f"🔍 Parsed to_date: {to_date}")
        except ValueError as e:
            print(f"🔍 Error parsing to_date: {e}")
            to_date = None
    
    # Get sales - only count paid sales for revenue
    sales_queryset = Sale.objects.filter(status='completed')
    if from_date:
        sales_queryset = sales_queryset.filter(sale_date__gte=from_date)
    if to_date:
        sales_queryset = sales_queryset.filter(sale_date__lte=to_date)
    
    # Only count paid sales for revenue
    paid_sales_queryset = sales_queryset.filter(paid_amount__gt=0)
    total_revenue = paid_sales_queryset.aggregate(total=Sum('final_amount'))['total'] or 0
    
    # Get purchases (shipments)
    shipments_queryset = ChickenShipment.objects.all()
    print(f"🔍 Initial shipments count: {shipments_queryset.count()}")
    
    if from_date:
        shipments_queryset = shipments_queryset.filter(shipment_date__gte=from_date)
        print(f"🔍 After from_date filter: {shipments_queryset.count()}")
    if to_date:
        shipments_queryset = shipments_queryset.filter(shipment_date__lte=to_date)
        print(f"🔍 After to_date filter: {shipments_queryset.count()}")
    
    # Debug: Check individual shipments
    for shipment in shipments_queryset[:5]:  # Show first 5 shipments
        print(f"🔍 Shipment: {shipment.shipment_date} - Amount: {shipment.total_amount} - ID: {shipment.id}")
    
    # Try different aggregation approaches
    total_purchases = shipments_queryset.aggregate(total=Sum('total_amount'))['total'] or 0
    print(f"🔍 Raw total_purchases from DB: {total_purchases}")
    
    # Alternative: sum manually to debug
    manual_sum = sum(shipment.total_amount for shipment in shipments_queryset)
    print(f"🔍 Manual sum of purchases: {manual_sum}")
    
    # Check if there are any null values
    null_amounts = shipments_queryset.filter(total_amount__isnull=True).count()
    print(f"🔍 Shipments with null total_amount: {null_amounts}")
    
    # Check zero amounts
    zero_amounts = shipments_queryset.filter(total_amount=0).count()
    print(f"🔍 Shipments with zero total_amount: {zero_amounts}")
    
    # Get expenses
    expenses_queryset = Expense.objects.filter(is_deleted=False)
    if from_date:
        expenses_queryset = expenses_queryset.filter(expense_date__gte=from_date)
    if to_date:
        expenses_queryset = expenses_queryset.filter(expense_date__lte=to_date)
    
    total_expenses = expenses_queryset.aggregate(total=Sum('amount'))['total'] or 0
    
    # Calculate operational expenses (total expenses minus purchases)
    operational_expenses = total_expenses - total_purchases
    
    # Calculate profit/loss
    net_profit = total_revenue - total_expenses
    profit_margin = (net_profit / total_revenue * 100) if total_revenue > 0 else 0
    
    print(f"🔍 Total revenue: {total_revenue}")
    print(f"🔍 Total purchases: {total_purchases}")
    print(f"🔍 Total expenses: {total_expenses}")
    print(f"🔍 Operational expenses: {operational_expenses}")
    print(f"🔍 Net profit: {net_profit}")
    print(f"🔍 Profit margin: {profit_margin}")
    
    return Response({
        'revenue': {
            'total': total_revenue,
            'sales_count': paid_sales_queryset.count(),  # Only paid sales count
        },
        'purchases': {
            'total': total_purchases,
            'shipments_count': shipments_queryset.count(),
        },
        'expenses': {
            'total': total_expenses,
            'operational': operational_expenses,
            'expenses_count': expenses_queryset.count(),
        },
        'profit': {
            'net_profit': net_profit,
            'profit_margin': profit_margin,
        },
        'filters': {
            'from_date': from_date,
            'to_date': to_date,
        }
    })

