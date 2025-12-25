from django.contrib import admin
from .models import Sale, SaleItem


class SaleItemInline(admin.TabularInline):
    model = SaleItem
    extra = 1
    fields = ['product_name', 'quantity', 'unit_price', 'total_price', 'weight', 'unit']


@admin.register(Sale)
class SaleAdmin(admin.ModelAdmin):
    list_display = [
        'invoice_number', 'customer_name', 'total_amount', 'paid_amount', 
        'remaining_amount', 'payment_method', 'status', 'sale_date'
    ]
    list_filter = [
        'status', 'payment_method', 'sale_date', 'created_date'
    ]
    search_fields = [
        'invoice_number', 'customer_name', 'customer_phone', 'remarks'
    ]
    readonly_fields = ['invoice_number', 'created_date', 'updated_date', 'created_by']
    date_hierarchy = 'sale_date'
    inlines = [SaleItemInline]
    
    fieldsets = (
        ('Sale Information', {
            'fields': ('invoice_number', 'customer_name', 'customer_phone', 'status')
        }),
        ('Payment Details', {
            'fields': ('total_amount', 'paid_amount', 'remaining_amount', 'payment_method')
        }),
        ('Dates', {
            'fields': ('sale_date', 'created_date', 'updated_date'),
            'classes': ('collapse',)
        }),
        ('Additional Information', {
            'fields': ('remarks', 'created_by'),
            'classes': ('collapse',)
        }),
    )
    
    def save_model(self, request, obj, form, change):
        if not change:  # Only set created_by for new objects
            obj.created_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(SaleItem)
class SaleItemAdmin(admin.ModelAdmin):
    list_display = [
        'sale', 'product_name', 'quantity', 'unit_price', 'total_price'
    ]
    list_filter = ['sale__status', 'sale__sale_date']
    search_fields = [
        'sale__invoice_number', 'sale__customer_name', 'product_name'
    ]
    readonly_fields = ['total_price']
    
    fieldsets = (
        ('Sale Item Details', {
            'fields': ('sale', 'product_name', 'quantity', 'unit_price', 'total_price', 'weight', 'unit')
        }),
    )
