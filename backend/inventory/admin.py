from django.contrib import admin
from .models import InventoryItem, InventoryTransaction, CustomInventoryItem


@admin.register(CustomInventoryItem)
class CustomInventoryItemAdmin(admin.ModelAdmin):
    list_display = ['name', 'description', 'piece_weight', 'pieces_per_packet', 'is_active', 'created_date', 'created_by']
    list_filter = ['is_active', 'created_date']
    search_fields = ['name', 'description']
    readonly_fields = ['created_date', 'updated_date']
    ordering = ['name']


@admin.register(InventoryItem)
class InventoryItemAdmin(admin.ModelAdmin):
    list_display = [
        'item_name', 'item_type', 'chicken_type', 'number_of_packets', 
        'unit_price', 'owner_type', 'delivery_date', 'created_date', 'is_deleted'
    ]
    list_filter = [
        'item_type', 'chicken_type', 'owner_type', 'delivery_date', 
        'created_date', 'is_deleted'
    ]
    search_fields = ['item_name', 'custom_item_name', 'created_by__username']
    readonly_fields = ['created_date', 'updated_date', 'created_by']
    date_hierarchy = 'created_date'
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('item_name', 'item_type', 'chicken_type', 'owner_type')
        }),
        ('Custom Item Details', {
            'fields': ('custom_item_name', 'piece_weight', 'pieces_per_packet'),
            'classes': ('collapse',)
        }),
        ('Custom Chicken Details', {
            'fields': ('custom_weight', 'custom_chicken_count'),
            'classes': ('collapse',)
        }),
        ('Quantity and Pricing', {
            'fields': ('number_of_packets', 'unit_price')
        }),
        ('Dates', {
            'fields': ('delivery_date', 'created_date', 'updated_date'),
            'classes': ('collapse',)
        }),
        ('Status', {
            'fields': ('is_deleted', 'created_by')
        }),
    )
    
    def save_model(self, request, obj, form, change):
        if not change:  # Only set created_by for new objects
            obj.created_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(InventoryTransaction)
class InventoryTransactionAdmin(admin.ModelAdmin):
    list_display = [
        'inventory_item', 'transaction_type', 'quantity', 'price', 
        'transaction_date', 'customer_name', 'created_date'
    ]
    list_filter = [
        'transaction_type', 'transaction_date', 'created_date', 
        'inventory_item__item_type'
    ]
    search_fields = [
        'inventory_item__item_name', 'customer_name', 'remarks', 
        'created_by__username'
    ]
    readonly_fields = ['created_date', 'created_by']
    date_hierarchy = 'transaction_date'
    
    fieldsets = (
        ('Transaction Details', {
            'fields': ('inventory_item', 'transaction_type', 'quantity', 'price')
        }),
        ('Customer Information', {
            'fields': ('customer_name', 'remarks'),
            'classes': ('collapse',)
        }),
        ('Dates', {
            'fields': ('transaction_date', 'created_date'),
            'classes': ('collapse',)
        }),
        ('User', {
            'fields': ('created_by',),
            'classes': ('collapse',)
        }),
    )
    
    def save_model(self, request, obj, form, change):
        if not change:  # Only set created_by for new objects
            obj.created_by = request.user
        super().save_model(request, obj, form, change)
