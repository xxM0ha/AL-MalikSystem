from django.contrib import admin
from django.contrib.admin import AdminSite
from django.utils.html import format_html


class PoultrySlaughterhouseAdminSite(AdminSite):
    site_header = 'نظام إدارة مجزرة الدجاج'
    site_title = 'مجزرة الدجاج'
    index_title = 'مرحباً بك في نظام إدارة مجزرة الدجاج'
    site_url = '/dashboard'


# Create custom admin site instance
admin_site = PoultrySlaughterhouseAdminSite(name='poultry_admin')

# Customize the admin site
admin.site.site_header = 'نظام إدارة مجزرة الدجاج'
admin.site.site_title = 'مجزرة الدجاج'
admin.site.index_title = 'مرحباً بك في نظام إدارة مجزرة الدجاج'

# Add custom CSS for RTL support
admin.site.site_url = '/dashboard'

# Custom admin actions
@admin.action(description="Mark selected items as deleted")
def mark_as_deleted(modeladmin, request, queryset):
    queryset.update(is_deleted=True)
    modeladmin.message_user(request, f"{queryset.count()} items marked as deleted.")

@admin.action(description="Mark selected items as active")
def mark_as_active(modeladmin, request, queryset):
    queryset.update(is_deleted=False)
    modeladmin.message_user(request, f"{queryset.count()} items marked as active.")

# Add these actions to relevant models
from inventory.models import InventoryItem
from expenses.models import Expense

# Add custom actions to InventoryItem admin
class InventoryItemAdmin(admin.ModelAdmin):
    actions = [mark_as_deleted, mark_as_active]

# Add custom actions to Expense admin  
class ExpenseAdmin(admin.ModelAdmin):
    actions = [mark_as_deleted, mark_as_active]
