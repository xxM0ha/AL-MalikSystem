from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator


class ExpenseCategory(models.Model):
    """Flexible expense category model for dynamic category management"""
    name = models.CharField(max_length=100, unique=True, verbose_name="اسم الفئة")
    description = models.TextField(blank=True, null=True, verbose_name="الوصف")
    is_active = models.BooleanField(default=True, verbose_name="نشط")
    created_date = models.DateTimeField(auto_now_add=True, verbose_name="تاريخ الإنشاء")
    updated_date = models.DateTimeField(auto_now=True, verbose_name="تاريخ التحديث")
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, verbose_name="أنشئ بواسطة", null=True, blank=True)
    
    class Meta:
        verbose_name = "فئة المصروفات"
        verbose_name_plural = "فئات المصروفات"
        ordering = ['name']
    
    def __str__(self):
        return self.name


class Expense(models.Model):
    # Basic Information
    description = models.CharField(max_length=500, verbose_name="الوصف")
    category = models.ForeignKey(ExpenseCategory, on_delete=models.PROTECT, verbose_name="نوع المصروف")
    amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)], verbose_name="المبلغ")
    
    # Dates
    expense_date = models.DateField(verbose_name="تاريخ المصروف")
    created_date = models.DateTimeField(auto_now_add=True, verbose_name="تاريخ الإنشاء")
    updated_date = models.DateTimeField(auto_now=True, verbose_name="تاريخ التحديث")
    
    # Additional Information
    remarks = models.TextField(blank=True, null=True, verbose_name="ملاحظات")
    receipt_number = models.CharField(max_length=100, blank=True, null=True, verbose_name="رقم الإيصال")
    
    # Status
    is_deleted = models.BooleanField(default=False, verbose_name="محذوف")
    
    # User who created the expense
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, verbose_name="أنشئ بواسطة", null=True, blank=True)
    
    class Meta:
        verbose_name = "مصروف"
        verbose_name_plural = "المصروفات"
        ordering = ['-expense_date']
    
    def __str__(self):
        return f"{self.category.name} - {self.amount} دينار عراقي - {self.expense_date}"
