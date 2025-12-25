from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator


class CustomInventoryItem(models.Model):
    """Flexible custom inventory item model for dynamic item management"""
    name = models.CharField(max_length=100, unique=True, verbose_name="اسم المنتج المخصص")
    description = models.TextField(blank=True, null=True, verbose_name="الوصف")
    piece_weight = models.DecimalField(max_digits=5, decimal_places=2, default=0.5, verbose_name="وزن القطعة (كيلو)")
    pieces_per_packet = models.IntegerField(default=1, verbose_name="عدد القطع في الكرتون")
    is_active = models.BooleanField(default=True, verbose_name="نشط")
    created_date = models.DateTimeField(auto_now_add=True, verbose_name="تاريخ الإنشاء")
    updated_date = models.DateTimeField(auto_now=True, verbose_name="تاريخ التحديث")
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, verbose_name="أنشئ بواسطة", null=True, blank=True)
    
    class Meta:
        verbose_name = "منتج مخصص"
        verbose_name_plural = "المنتجات المخصصة"
        ordering = ['name']
    
    def __str__(self):
        return self.name


class InventoryItem(models.Model):
    ITEM_TYPE_CHOICES = [
        ('chicken', 'دجاج كامل'),
        ('custom', 'منتج مخصص'),
    ]
    
    CHICKEN_TYPE_CHOICES = [
        ('0.8 kg', '0.8 kg'),
        ('1.0 kg', '1.0 kg'),
        ('1.2 kg', '1.2 kg'),
        ('1.5 kg', '1.5 kg'),
        ('1.7 kg', '1.7 kg'),
        ('1.8 kg', '1.8 kg'),
        ('2.0 kg', '2.0 kg'),
        ('2.2 kg', '2.2 kg'),
        ('2.5 kg', '2.5 kg'),
        ('3.0 kg', '3.0 kg'),
        ('custom', 'أخرى - وزن مخصص'),
    ]
    
    OWNER_TYPE_CHOICES = [
        ('الملك', 'الملك'),
        ('الكفيل', 'الكفيل'),
    ]
    
    # Basic Information
    item_name = models.CharField(max_length=200, verbose_name="اسم المنتج")
    item_type = models.CharField(max_length=20, choices=ITEM_TYPE_CHOICES, verbose_name="نوع المنتج")
    chicken_type = models.CharField(max_length=50, choices=CHICKEN_TYPE_CHOICES, blank=True, null=True, verbose_name="نوع الدجاج")
    custom_item_name = models.CharField(max_length=200, blank=True, null=True, verbose_name="اسم المنتج المخصص")
    
    # Weight and Quantity Details
    piece_weight = models.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(0.01)], verbose_name="وزن القطعة")
    pieces_per_packet = models.IntegerField(validators=[MinValueValidator(1)], verbose_name="عدد القطع في الباكيت")
    custom_weight = models.DecimalField(max_digits=8, decimal_places=2, blank=True, null=True, verbose_name="الوزن المخصص")
    custom_chicken_count = models.IntegerField(blank=True, null=True, verbose_name="عدد الدجاج المخصص")
    
    # Inventory Details
    number_of_packets = models.IntegerField(validators=[MinValueValidator(1)], verbose_name="عدد الباكيتات")
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)], verbose_name="سعر الوحدة")
    owner_type = models.CharField(max_length=20, choices=OWNER_TYPE_CHOICES, verbose_name="نوع المالك")
    
    # Dates
    delivery_date = models.DateField(verbose_name="تاريخ التسليم")
    created_date = models.DateTimeField(auto_now_add=True, verbose_name="تاريخ الإنشاء")
    updated_date = models.DateTimeField(auto_now=True, verbose_name="تاريخ التحديث")
    
    # Status
    is_deleted = models.BooleanField(default=False, verbose_name="محذوف")
    
    # User who created the item
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, verbose_name="أنشئ بواسطة")
    
    class Meta:
        verbose_name = "عنصر المخزون"
        verbose_name_plural = "عناصر المخزون"
        ordering = ['-created_date']
    
    def __str__(self):
        return f"{self.item_name} - {self.number_of_packets} باكيت"
    
    @property
    def total_pieces(self):
        """Calculate total number of pieces"""
        if self.item_type == 'chicken':
            if self.chicken_type == 'custom':
                return self.number_of_packets * (self.custom_chicken_count or 10)
            elif self.chicken_type:
                return self.number_of_packets * 10
            else:
                # No chicken type specified, use default
                return self.number_of_packets * 10
        else:
            return self.number_of_packets * (self.pieces_per_packet or 10)
    
    @property
    def total_weight(self):
        """Calculate total weight"""
        if self.item_type == 'chicken':
            if self.chicken_type == 'custom':
                return self.number_of_packets * (self.custom_chicken_count or 10) * (self.custom_weight or 1.0)
            elif self.chicken_type:
                # Extract weight from chicken type
                try:
                    weight_str = self.chicken_type.split()[0]
                    weight = float(weight_str)
                    return self.number_of_packets * 10 * weight
                except (ValueError, IndexError):
                    # Fallback to default weight
                    return self.number_of_packets * 10 * 1.0
            else:
                # No chicken type specified, use default
                return self.number_of_packets * 10 * 1.0
        else:
            return self.number_of_packets * (self.pieces_per_packet or 10) * (self.piece_weight or 0.25)


class InventoryTransaction(models.Model):
    TRANSACTION_TYPE_CHOICES = [
        ('in', 'إدخال'),
        ('out', 'إخراج'),
        ('adjustment', 'تعديل'),
    ]
    
    inventory_item = models.ForeignKey(InventoryItem, on_delete=models.CASCADE, verbose_name="عنصر المخزون")
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPE_CHOICES, verbose_name="نوع المعاملة")
    quantity = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="الكمية")
    price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True, verbose_name="السعر")
    transaction_date = models.DateField(verbose_name="تاريخ المعاملة")
    customer_name = models.CharField(max_length=200, blank=True, null=True, verbose_name="اسم العميل")
    remarks = models.TextField(blank=True, null=True, verbose_name="ملاحظات")
    created_date = models.DateTimeField(auto_now_add=True, verbose_name="تاريخ الإنشاء")
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, verbose_name="أنشئ بواسطة")
    
    class Meta:
        verbose_name = "معاملة المخزون"
        verbose_name_plural = "معاملات المخزون"
        ordering = ['-transaction_date']
    
    def __str__(self):
        return f"{self.transaction_type} - {self.inventory_item.item_name} - {self.quantity}"