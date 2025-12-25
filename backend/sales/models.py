from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator


class Sale(models.Model):
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'نقداً'),
        ('card', 'بطاقة ائتمان'),
        ('transfer', 'تحويل بنكي'),
        ('check', 'شيك'),
    ]
    
    STATUS_CHOICES = [
        ('pending', 'معلق'),
        ('completed', 'مكتمل'),
        ('cancelled', 'ملغي'),
        ('refunded', 'مسترد'),
    ]
    
    # Basic Information
    customer_name = models.CharField(max_length=200, verbose_name="اسم العميل")
    customer_phone = models.CharField(max_length=20, blank=True, null=True, verbose_name="رقم الهاتف")
    customer_address = models.TextField(blank=True, null=True, verbose_name="العنوان")
    
    # Sale Details
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0, validators=[MinValueValidator(0)], verbose_name="إجمالي المبلغ")
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0, verbose_name="مبلغ الخصم")
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0, verbose_name="مبلغ الضريبة")
    final_amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)], verbose_name="المبلغ النهائي")
    
    # Payment Information
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='cash', verbose_name="طريقة الدفع")
    paid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0, verbose_name="المبلغ المدفوع")
    remaining_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0, verbose_name="المبلغ المتبقي")
    payment_status = models.CharField(max_length=20, default='غير مدفوع', verbose_name="حالة الدفع")
    
    # Status and Dates
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='completed', verbose_name="الحالة")
    sale_date = models.DateField(verbose_name="تاريخ البيع")
    created_date = models.DateTimeField(auto_now_add=True, verbose_name="تاريخ الإنشاء")
    updated_date = models.DateTimeField(auto_now=True, verbose_name="تاريخ التحديث")
    
    # Additional Information
    remarks = models.TextField(blank=True, null=True, verbose_name="ملاحظات")
    invoice_number = models.CharField(max_length=50, unique=True, verbose_name="رقم الفاتورة")
    
    # User who created the sale
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, verbose_name="أنشئ بواسطة")
    
    class Meta:
        verbose_name = "بيع"
        verbose_name_plural = "المبيعات"
        ordering = ['-sale_date']
    
    def __str__(self):
        return f"فاتورة {self.invoice_number} - {self.customer_name}"
    
    def save(self, *args, **kwargs):
        # Calculate final amount only if total_amount is not None
        if self.total_amount is not None:
            # Ensure all amounts are properly initialized
            discount = self.discount_amount or 0
            tax = self.tax_amount or 0
            paid = self.paid_amount or 0
            
            self.final_amount = self.total_amount - discount + tax
            self.remaining_amount = self.final_amount - paid
            
            # Calculate payment status based on paid amount
            if paid == 0:
                self.payment_status = 'غير مدفوع'
            elif paid >= self.final_amount:
                self.payment_status = 'مدفوع بالكامل'
            else:
                self.payment_status = 'مدفوع جزئياً'
        else:
            # If total_amount is None, set default values
            self.final_amount = 0
            self.remaining_amount = 0
            self.payment_status = 'غير مدفوع'
        
        # Generate invoice number if not provided
        if not self.invoice_number:
            last_sale = Sale.objects.order_by('-id').first()
            if last_sale:
                last_number = int(last_sale.invoice_number.split('-')[1])
                self.invoice_number = f"INV-{last_number + 1:06d}"
            else:
                self.invoice_number = "INV-000000"  # Start from 0 instead of 1
        
        super().save(*args, **kwargs)
    
    def calculate_total_from_items(self):
        """Calculate total amount from sale items"""
        return sum(item.total_price or 0 for item in self.items.all())


class SaleItem(models.Model):
    sale = models.ForeignKey(Sale, on_delete=models.CASCADE, related_name='items', verbose_name="البيع")
    product_name = models.CharField(max_length=200, verbose_name="اسم المنتج")
    quantity = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)], verbose_name="الكمية")
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)], verbose_name="سعر الوحدة")
    total_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)], verbose_name="السعر الإجمالي")
    weight = models.DecimalField(max_digits=8, decimal_places=2, blank=True, null=True, verbose_name="الوزن")
    unit = models.CharField(max_length=20, default='قطعة', verbose_name="الوحدة")
    
    class Meta:
        verbose_name = "عنصر البيع"
        verbose_name_plural = "عناصر البيع"
    
    def __str__(self):
        return f"{self.product_name} - {self.quantity} {self.unit}"
    
    def save(self, *args, **kwargs):
        # Don't override total_price if it's already set (provided by frontend)
        # The frontend calculates the correct total_price based on weight and price per kilo
        super().save(*args, **kwargs)

