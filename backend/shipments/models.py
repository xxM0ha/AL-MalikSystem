from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator


class ChickenShipment(models.Model):
    SHIPMENT_STATUS_CHOICES = [
        ('pending', 'معلق'),
        ('in_transit', 'قيد النقل'),
        ('delivered', 'تم التسليم'),
        ('cancelled', 'ملغي'),
    ]
    
    PAYMENT_STATUS_CHOICES = [
        ('مدفوع', 'مدفوع'),
        ('مدفوع بالكامل', 'مدفوع بالكامل'),
        ('غير مدفوع', 'غير مدفوع'),
        ('مدفوع جزئياً', 'مدفوع جزئياً'),
    ]
    
    # Basic Information
    supplier_name = models.CharField(max_length=200, verbose_name="اسم المورد")
    supplier_phone = models.CharField(max_length=20, blank=True, null=True, verbose_name="رقم هاتف المورد")
    supplier_address = models.TextField(blank=True, null=True, verbose_name="عنوان المورد")
    
    # Shipment Details
    quantity = models.IntegerField(validators=[MinValueValidator(0)], verbose_name="الكمية", default=0)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)], verbose_name="إجمالي المبلغ")
    
    # Additional Shipment Details
    driver_name = models.CharField(max_length=200, blank=True, null=True, verbose_name="اسم السائق")
    vehicle_id = models.CharField(max_length=100, blank=True, null=True, verbose_name="رقم المركبة")
    total_weight = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True, verbose_name="الوزن الإجمالي")
    number_of_chickens = models.IntegerField(blank=True, null=True, verbose_name="عدد الدجاج")
    damage_losses = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True, verbose_name="الخسائر والأضرار")
    price_per_kg = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True, verbose_name="السعر لكل كيلو")
    transportation_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True, verbose_name="سعر النقل")
    net_weight = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True, verbose_name="الوزن الصافي")
    average_weight = models.DecimalField(max_digits=8, decimal_places=2, blank=True, null=True, verbose_name="متوسط الوزن")
    paid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0, verbose_name="المبلغ المدفوع")
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='غير مدفوع', verbose_name="حالة الدفع")
    
    # Dates
    shipment_date = models.DateField(verbose_name="تاريخ الشحنة")
    expected_delivery_date = models.DateField(verbose_name="تاريخ التسليم المتوقع")
    actual_delivery_date = models.DateField(blank=True, null=True, verbose_name="تاريخ التسليم الفعلي")
    date = models.DateField(blank=True, null=True, verbose_name="التاريخ")
    created_date = models.DateTimeField(auto_now_add=True, verbose_name="تاريخ الإنشاء")
    updated_date = models.DateTimeField(auto_now=True, verbose_name="تاريخ التحديث")
    
    # Additional Information
    remarks = models.TextField(blank=True, null=True, verbose_name="ملاحظات")
    invoice_number = models.CharField(max_length=100, blank=True, null=True, verbose_name="رقم الفاتورة")
    
    # User who created the shipment
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, verbose_name="أنشئ بواسطة")
    
    class Meta:
        verbose_name = "شحنة دجاج"
        verbose_name_plural = "شحنات الدجاج"
        ordering = ['-shipment_date']
    
    def __str__(self):
        return f"شحنة {self.supplier_name} - {self.quantity} دجاج - {self.shipment_date}"
    
    def save(self, *args, **kwargs):
        # Calculate payment status based on paid amount
        if self.paid_amount == 0:
            self.payment_status = 'غير مدفوع'
        elif self.paid_amount >= self.total_amount:
            self.payment_status = 'مدفوع بالكامل'
        else:
            self.payment_status = 'مدفوع جزئياً'
        
        super().save(*args, **kwargs)

