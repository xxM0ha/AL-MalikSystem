from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class FinancialTransaction(models.Model):
    TRANSACTION_TYPES = [
        ('إيداع', 'إيداع'),
        ('سحب', 'سحب'),
    ]
    
    type = models.CharField(max_length=10, choices=TRANSACTION_TYPES, verbose_name='نوع المعاملة')
    amount = models.DecimalField(max_digits=15, decimal_places=2, verbose_name='المبلغ')
    date = models.DateTimeField(default=timezone.now, verbose_name='التاريخ')
    notes = models.TextField(blank=True, null=True, verbose_name='الملاحظات')
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, verbose_name='تم الإنشاء بواسطة')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الإنشاء')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='تاريخ التحديث')
    
    class Meta:
        verbose_name = 'معاملة مالية'
        verbose_name_plural = 'المعاملات المالية'
        ordering = ['-date']
    
    def __str__(self):
        return f"{self.type} - {self.amount} د.ع - {self.date.strftime('%Y-%m-%d')}"
    
    def save(self, *args, **kwargs):
        # If no user is set, use the first available user (for initial setup)
        if not self.created_by_id:
            first_user = User.objects.first()
            if first_user:
                self.created_by = first_user
        super().save(*args, **kwargs)
