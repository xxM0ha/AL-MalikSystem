import React, { useState, useEffect } from 'react';
import { useQuery } from 'react-query';
import { inventoryAPI, salesAPI } from '../services/api';

const SalesForm = ({ onSubmit, initialData, onCancel }) => {
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    customer_address: '',
    total_amount: 0,
    discount_amount: 0,
    tax_amount: 0,
    final_amount: 0,
    payment_method: 'cash',
    paid_amount: 0,
    remaining_amount: 0,
    payment_status: 'غير مدفوع',
    status: 'completed',
    sale_date: new Date().toISOString().split('T')[0],
    remarks: ''
  });

  const [currentSaleItems, setCurrentSaleItems] = useState([]);
  const [currentTotalPacketWeight, setCurrentTotalPacketWeight] = useState(1.0);

  // Fetch inventory items for material type selection
  const { data: inventoryItems = [] } = useQuery(
    'inventory-items-for-sales-form',
    () => inventoryAPI.getItemsForSales().then(res => {
      // Handle paginated response - return the results array
      const items = res.data.results || res.data;
      
      // Group items by name and sum their quantities
      const groupedItems = items.reduce((acc, item) => {
        const existingItem = acc.find(grouped => grouped.item_name === item.item_name);
        
        if (existingItem) {
          // Sum quantities for same item
          existingItem.number_of_packets += item.number_of_packets;
          existingItem.total_pieces += item.total_pieces;
          existingItem.total_weight += item.total_weight;
        } else {
          // Add new item to grouped list
          acc.push({
            ...item,
            number_of_packets: item.number_of_packets,
            total_pieces: item.total_pieces,
            total_weight: item.total_weight
          });
        }
        
        return acc;
      }, []);
      
      return groupedItems;
    }),
    {
      staleTime: 30 * 1000, // 30 seconds - more responsive to changes
      refetchOnWindowFocus: true,
      onError: (error) => {
        console.error('Error fetching inventory items:', error);
      }
    }
  );

  useEffect(() => {
    if (initialData) {
      // Load all form data including total_amount for editing
      setFormData({
        customer_name: initialData.customer_name || '',
        customer_phone: initialData.customer_phone || '',
        customer_address: initialData.customer_address || '',
        total_amount: initialData.total_amount || 0,
        discount_amount: initialData.discount_amount || 0,
        tax_amount: initialData.tax_amount || 0,
        final_amount: initialData.final_amount || 0,
        payment_method: initialData.payment_method || 'cash',
        paid_amount: initialData.paid_amount || 0,
        remaining_amount: initialData.remaining_amount || 0,
        payment_status: initialData.payment_status || 'غير مدفوع',
        status: initialData.status || 'completed',
        sale_date: initialData.sale_date || new Date().toISOString().split('T')[0],
        remarks: initialData.remarks || ''
      });
      
      // Load items for editing - map backend structure to frontend structure
      if (initialData.items) {
        const mappedItems = initialData.items.map(item => ({
          materialType: item.product_name,
          pricePerKilo: parseFloat(item.unit_price),
          packetsCount: parseFloat(item.quantity),
          weightPerPacket: parseFloat(item.weight) / parseFloat(item.quantity), // Calculate weight per packet
          totalWeight: parseFloat(item.weight),
          totalAmount: parseFloat(item.total_price)
        }));
        setCurrentSaleItems(mappedItems);
      }
    }
  }, [initialData]);

  // Load available materials from inventory
  useEffect(() => {
    // Materials are now loaded from inventory API
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Update packet weight when material type changes
    if (name === 'material_type') {
      const material = inventoryItems.find(m => m.item_name === value);
      if (material) {
        // Use the total_weight divided by number_of_packets to get weight per packet
        const weightPerPacket = material.total_weight / material.number_of_packets;
        setCurrentTotalPacketWeight(weightPerPacket);
      }
    }

    // Update payment status when paid amount changes
    if (name === 'paid_amount') {
      const totalAmount = currentSaleItems.reduce((sum, item) => sum + parseFloat(item.totalAmount || 0), 0);
      const paidAmount = parseFloat(value) || 0;
      
      if (paidAmount === 0) {
        setFormData(prev => ({ ...prev, payment_status: 'غير مدفوع' }));
      } else if (paidAmount < totalAmount) {
        setFormData(prev => ({ ...prev, payment_status: 'مدفوع جزئياً' }));
      } else {
        setFormData(prev => ({ ...prev, payment_status: 'مدفوع بالكامل' }));
      }
    }
  };

  const handlePaymentStatusChange = (e) => {
    const status = e.target.value;
    setFormData(prev => ({ ...prev, payment_status: status }));

    const totalAmount = currentSaleItems.reduce((sum, item) => sum + parseFloat(item.totalAmount || 0), 0);
    
    switch (status) {
      case 'غير مدفوع':
        setFormData(prev => ({ ...prev, paid_amount: 0 }));
        break;
      case 'مدفوع جزئياً':
        setFormData(prev => ({ ...prev, paid_amount: 0 }));
        break;
      case 'مدفوع بالكامل':
        setFormData(prev => ({ ...prev, paid_amount: totalAmount }));
        break;
    }
  };

  const addItem = () => {
    if (!formData.material_type || formData.price_per_kilo <= 0 || formData.packets_to_sell <= 0) {
      alert('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    // Check if we're trying to sell more than available
    const selectedItem = inventoryItems.find(item => item.item_name === formData.material_type);
    if (selectedItem && formData.packets_to_sell > selectedItem.number_of_packets) {
      alert(`لا يمكن بيع أكثر من ${selectedItem.number_of_packets} كارتون متاح من ${selectedItem.item_name}`);
      return;
    }

    // Check if we already have this item in the sale
    const existingItem = currentSaleItems.find(item => item.materialType === formData.material_type);
    if (existingItem) {
      const totalRequested = existingItem.packetsCount + formData.packets_to_sell;
      if (selectedItem && totalRequested > selectedItem.number_of_packets) {
        alert(`إجمالي الكمية المطلوبة (${totalRequested}) يتجاوز الكمية المتاحة (${selectedItem.number_of_packets}) من ${selectedItem.item_name}`);
        return;
      }
    }

    const newItem = {
      materialType: formData.material_type,
      pricePerKilo: parseFloat(formData.price_per_kilo),
      packetsCount: parseFloat(formData.packets_to_sell),
      weightPerPacket: currentTotalPacketWeight,
      totalWeight: Math.round((parseFloat(formData.packets_to_sell) * currentTotalPacketWeight) * 100) / 100,
      totalAmount: Math.round((parseFloat(formData.packets_to_sell) * currentTotalPacketWeight * parseFloat(formData.price_per_kilo)) * 100) / 100
    };

    setCurrentSaleItems(prev => [...prev, newItem]);
    
    // Clear item inputs
    setFormData(prev => ({
      ...prev,
      material_type: '',
      price_per_kilo: 0,
      packets_to_sell: 1
    }));
  };

  const removeItem = (index) => {
    setCurrentSaleItems(prev => prev.filter((_, i) => i !== index));
  };

  const getTotalAmount = () => {
    const total = currentSaleItems.reduce((sum, item) => sum + parseFloat(item.totalAmount || 0), 0);
    return Math.round(total * 100) / 100;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.customer_name) {
      alert('يرجى إدخال اسم العميل');
      return;
    }

    if (currentSaleItems.length === 0) {
      alert('يرجى إضافة عنصر واحد على الأقل للبيع');
      return;
    }

    const totalAmount = getTotalAmount();
    const paidAmount = parseFloat(formData.paid_amount) || 0;

    // Map frontend item structure to backend expected structure
    const mappedItems = currentSaleItems.map(item => ({
      product_name: item.materialType,
      quantity: Math.round(parseFloat(item.packetsCount) * 100) / 100,
      unit_price: Math.round(parseFloat(item.pricePerKilo) * 100) / 100,
      total_price: Math.round(parseFloat(item.totalAmount) * 100) / 100,
      weight: Math.round(parseFloat(item.totalWeight) * 100) / 100,
      unit: 'كارتون'
    }));

    // Check inventory availability before submitting
    try {
      const checkData = {
        items: mappedItems
      };
      
      // If this is an update (initialData exists), include the sale ID
      if (initialData && initialData.id) {
        checkData.sale_id = initialData.id;
      }
      
      const inventoryCheck = await salesAPI.checkInventory(checkData);
      
      if (!inventoryCheck.data.all_available) {
        let errorMessage = 'لا يوجد مخزون كافي للعناصر التالية:\n';
        Object.entries(inventoryCheck.data.availability).forEach(([product, info]) => {
          if (!info.available) {
            errorMessage += `\n- ${product}: المطلوب ${info.requested}، المتوفر ${info.total_available}`;
          }
        });
        alert(errorMessage);
        return;
      }
    } catch (error) {
      console.error('Error checking inventory:', error);
      // Continue with submission even if inventory check fails
    }

    const saleData = {
      customer_name: formData.customer_name,
      customer_phone: formData.customer_phone || '',
      customer_address: formData.customer_address || '',
      sale_date: formData.sale_date,
      payment_method: 'cash', // Default payment method
      paid_amount: Math.round(paidAmount * 100) / 100,
      total_amount: Math.round(totalAmount * 100) / 100,
      discount_amount: 0, // Default discount
      tax_amount: 0, // Default tax
      status: 'completed', // Default status
      remarks: formData.remarks || '',
      items: mappedItems
    };

    onSubmit(saleData);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <h2 className="text-lg font-semibold mb-4">
        {initialData ? 'تعديل البيع' : 'إضافة بيع جديد'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">اسم العميل:</label>
            <input
              type="text"
              name="customer_name"
              value={formData.customer_name}
              onChange={handleChange}
              className="input-field"
              placeholder="اسم العميل"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">رقم الهاتف:</label>
            <input
              type="text"
              name="customer_phone"
              value={formData.customer_phone || ''}
              onChange={handleChange}
              className="input-field"
              placeholder="رقم الهاتف"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">العنوان:</label>
            <input
              type="text"
              name="customer_address"
              value={formData.customer_address || ''}
              onChange={handleChange}
              className="input-field"
              placeholder="العنوان"
            />
          </div>
        </div>

        {/* Item Selection */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">نوع المادة:</label>
            <select
              name="material_type"
              value={formData.material_type}
              onChange={handleChange}
              className="input-field"
            >
              <option value="">اختر نوع المادة</option>
              {inventoryItems.map(item => (
                <option key={item.id} value={item.item_name}>
                  {item.item_type === 'custom' ? item.item_name : `${parseFloat(item.piece_weight).toFixed(1)} kg`}
                </option>
              ))}
            </select>
            {formData.material_type && (
              <div className="mt-1 text-sm text-gray-600">
                {(() => {
                  const selectedItem = inventoryItems.find(item => item.item_name === formData.material_type);
                  if (selectedItem) {
                    return `متاح: ${selectedItem.number_of_packets} كارتون (${selectedItem.total_pieces} قطعة)`;
                  }
                  return '';
                })()}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">سعر الكيلو:</label>
            <input
              type="number"
              step="0.01"
              name="price_per_kilo"
              value={formData.price_per_kilo}
              onChange={handleChange}
              onWheel={(e) => e.currentTarget.blur()}
              className="input-field"
              placeholder="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">عدد الكراتين:</label>
            <input
              type="number"
              step="0.01"
              name="packets_to_sell"
              value={formData.packets_to_sell}
              onChange={handleChange}
              onWheel={(e) => e.currentTarget.blur()}
              className="input-field"
              placeholder="1"
              min="0.1"
            />
          </div>
        </div>

        {/* Sale Date and Add Item Button */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ البيع:</label>
            <input
              type="date"
              name="sale_date"
              value={formData.sale_date}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">&nbsp;</label>
            <button
              type="button"
              onClick={addItem}
              className="w-full bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
            >
              إضافة عنصر
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">إجمالي المبلغ:</label>
            <div className="input-field bg-gray-50 text-center font-bold text-green-600">
              {getTotalAmount().toLocaleString()} دينار عراقي
            </div>
          </div>
        </div>

        {/* Payment Status and Paid Amount */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">حالة الدفع:</label>
            <select
              name="payment_status"
              value={formData.payment_status}
              onChange={handlePaymentStatusChange}
              className="input-field"
              required
            >
              <option value="غير مدفوع">غير مدفوع</option>
              <option value="مدفوع جزئياً">مدفوع جزئياً</option>
              <option value="مدفوع بالكامل">مدفوع بالكامل</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">المبلغ المدفوع:</label>
            <input
              type="number"
              step="0.01"
              name="paid_amount"
              value={formData.paid_amount}
              onChange={handleChange}
              onWheel={(e) => e.currentTarget.blur()}
              className={`input-field ${formData.payment_status === 'غير مدفوع' ? 'bg-gray-100' : ''}`}
              placeholder="0"
              disabled={formData.payment_status === 'غير مدفوع'}
              required
            />
          </div>
        </div>

                {/* Items Grid */}
        {currentSaleItems.length > 0 && (
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-lg font-semibold mb-4">العناصر المضافة</h3>
            <div className="overflow-x-auto">
              <table className="w-full" style={{direction: 'ltr'}}>
                <thead className="bg-gray-200">
                  <tr>
                    <th className="px-4 py-2 text-right">نوع المادة</th>
                    <th className="px-4 py-2 text-center">سعر الكيلو</th>
                    <th className="px-4 py-2 text-center">عدد الكراتين</th>
                    <th className="px-4 py-2 text-center">وزن الكرتون</th>
                    <th className="px-4 py-2 text-center">الوزن الإجمالي</th>
                    <th className="px-4 py-2 text-center">المبلغ الإجمالي</th>
                    <th className="px-4 py-2 text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {currentSaleItems.map((item, index) => (
                    <tr key={index} className="border-b">
                      <td className="px-4 py-2 text-right">{item.materialType}</td>
                      <td className="px-4 py-2 text-center">{item.pricePerKilo} د.ع</td>
                      <td className="px-4 py-2 text-center">{item.packetsCount}</td>
                      <td className="px-4 py-2 text-center">{item.weightPerPacket} كجم</td>
                      <td className="px-4 py-2 text-center">{item.totalWeight} كجم</td>
                      <td className="px-4 py-2 text-center font-semibold">{item.totalAmount} د.ع</td>
                      <td className="px-4 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div className="flex gap-4 pt-4">
          <button type="submit" className="btn-primary flex-1">
            {initialData ? 'تحديث البيع' : 'إضافة البيع'}
          </button>
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
};

export default SalesForm;
