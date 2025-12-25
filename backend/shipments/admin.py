from django.contrib import admin
from .models import ChickenShipment


@admin.register(ChickenShipment)
class ChickenShipmentAdmin(admin.ModelAdmin):
    list_display = [
        'supplier_name', 'quantity', 
        'total_amount', 'expected_delivery_date', 'created_date'
    ]
    list_filter = [
        'payment_status', 'expected_delivery_date', 'created_date'
    ]
    search_fields = [
        'supplier_name', 'supplier_phone', 'driver_name', 'vehicle_id', 'remarks', 'created_by__username'
    ]
    readonly_fields = ['total_amount', 'created_date', 'updated_date', 'created_by']
    date_hierarchy = 'expected_delivery_date'
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('supplier_name', 'supplier_phone', 'supplier_address')
        }),
        ('Shipment Details', {
            'fields': ('quantity', 'total_amount')
        }),
        ('Transportation', {
            'fields': ('driver_name', 'vehicle_id', 'transportation_price')
        }),
        ('Weight & Pricing', {
            'fields': ('total_weight', 'net_weight', 'average_weight', 'price_per_kg', 'damage_losses')
        }),
        ('Payment', {
            'fields': ('paid_amount', 'payment_status')
        }),
        ('Delivery Details', {
            'fields': ('shipment_date', 'expected_delivery_date', 'actual_delivery_date', 'date')
        }),
        ('Additional Information', {
            'fields': ('number_of_chickens', 'invoice_number', 'remarks')
        }),
        ('System Information', {
            'fields': ('created_date', 'updated_date', 'created_by'),
            'classes': ('collapse',)
        }),
    )
    
    def save_model(self, request, obj, form, change):
        if not change:  # Only set created_by for new objects
            obj.created_by = request.user
        super().save_model(request, obj, form, change)
