# Generated manually

from django.db import migrations

def migrate_categories(apps, schema_editor):
    """Migrate existing string categories to ExpenseCategory model"""
    Expense = apps.get_model('expenses', 'Expense')
    ExpenseCategory = apps.get_model('expenses', 'ExpenseCategory')
    User = apps.get_model('auth', 'User')
    
    # Get admin user or create one
    admin_user, created = User.objects.get_or_create(
        username='admin',
        defaults={
            'email': 'admin@poultry.com',
            'first_name': 'Admin',
            'last_name': 'User',
            'is_staff': True,
            'is_superuser': True
        }
    )
    
    # Create categories for existing expenses
    existing_categories = set()
    for expense in Expense.objects.all():
        if hasattr(expense, 'category') and isinstance(expense.category, str):
            existing_categories.add(expense.category)
    
    # Create category objects
    category_map = {}
    for category_name in existing_categories:
        category, created = ExpenseCategory.objects.get_or_create(
            name=category_name,
            defaults={
                'description': f'فئة مصروفات: {category_name}',
                'is_active': True,
                'created_by': admin_user
            }
        )
        category_map[category_name] = category
    
    # Update expenses to use foreign key
    for expense in Expense.objects.all():
        if hasattr(expense, 'category') and isinstance(expense.category, str):
            category = category_map.get(expense.category)
            if category:
                expense.category = category
                expense.save()

def reverse_migrate_categories(apps, schema_editor):
    """Reverse migration - convert back to string categories"""
    Expense = apps.get_model('expenses', 'Expense')
    
    for expense in Expense.objects.all():
        if hasattr(expense, 'category') and hasattr(expense.category, 'name'):
            expense.category = expense.category.name
            expense.save()

class Migration(migrations.Migration):

    dependencies = [
        ('expenses', '0003_expensecategory_alter_expense_category'),
    ]

    operations = [
        migrations.RunPython(migrate_categories, reverse_migrate_categories),
    ]
