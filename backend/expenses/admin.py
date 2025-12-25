from django.contrib import admin
from .models import Expense, ExpenseCategory


@admin.register(ExpenseCategory)
class ExpenseCategoryAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'description', 'is_active', 'created_date', 'created_by'
    ]
    list_filter = [
        'is_active', 'created_date'
    ]
    search_fields = [
        'name', 'description', 'created_by__username'
    ]
    readonly_fields = ['created_date', 'updated_date', 'created_by']
    
    fieldsets = (
        ('معلومات الفئة', {
            'fields': ('name', 'description', 'is_active')
        }),
        ('معلومات النظام', {
            'fields': ('created_date', 'updated_date', 'created_by'),
            'classes': ('collapse',)
        }),
    )
    
    actions = ['activate_categories', 'deactivate_categories']
    
    def activate_categories(self, request, queryset):
        updated = queryset.update(is_active=True)
        self.message_user(request, f'{updated} فئة تم تفعيلها بنجاح.')
    activate_categories.short_description = "تفعيل الفئات المحددة"
    
    def deactivate_categories(self, request, queryset):
        updated = queryset.update(is_active=False)
        self.message_user(request, f'{updated} فئة تم إلغاء تفعيلها بنجاح.')
    deactivate_categories.short_description = "إلغاء تفعيل الفئات المحددة"
    
    def save_model(self, request, obj, form, change):
        if not change:  # Only set created_by for new objects
            obj.created_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = [
        'category', 'description', 'amount', 
        'expense_date', 'is_deleted', 'created_date'
    ]
    list_filter = [
        'category', 'expense_date', 'created_date', 'is_deleted'
    ]
    search_fields = [
        'description', 'remarks', 'created_by__username', 'category__name'
    ]
    readonly_fields = ['created_date', 'updated_date', 'created_by']
    date_hierarchy = 'expense_date'
    
    # Group fields like in C# program
    fieldsets = (
        ('معلومات المصروف', {
            'fields': ('category', 'description', 'amount', 'expense_date')
        }),
        ('معلومات الإيصال', {
            'fields': ('receipt_number',),
            'classes': ('collapse',)
        }),
        ('ملاحظات إضافية', {
            'fields': ('remarks',),
            'classes': ('collapse',)
        }),
        ('معلومات النظام', {
            'fields': ('created_date', 'updated_date', 'is_deleted', 'created_by'),
            'classes': ('collapse',)
        }),
    )
    
    # Custom actions
    actions = ['mark_as_deleted', 'mark_as_active']
    
    def mark_as_deleted(self, request, queryset):
        updated = queryset.update(is_deleted=True)
        self.message_user(request, f'{updated} مصروف تم حذفه بنجاح.')
    mark_as_deleted.short_description = "حذف المصروفات المحددة"
    
    def mark_as_active(self, request, queryset):
        updated = queryset.update(is_deleted=False)
        self.message_user(request, f'{updated} مصروف تم تفعيله بنجاح.')
    mark_as_active.short_description = "تفعيل المصروفات المحددة"
    
    def save_model(self, request, obj, form, change):
        if not change:  # Only set created_by for new objects
            obj.created_by = request.user
        super().save_model(request, obj, form, change)
