import React, { useState, useEffect } from 'react';

const ShipmentsForm = ({ onSubmit, initialData, onCancel }) => {
  const [formData, setFormData] = useState({
    supplier_name: '',
    supplier_phone: '',
    supplier_address: '',
    number_of_chickens: 0,
    total_amount: 0,
    driver_name: '',
    vehicle_id: '',
    total_weight: '',
    damage_losses: '',
    price_per_kg: '',
    transportation_price: '',
    net_weight: '',
    average_weight: '',
    paid_amount: 0,
    payment_status: 'غير مدفوع',
    shipment_date: new Date().toISOString().split('T')[0], // Default to today
    expected_delivery_date: '',
    actual_delivery_date: '',
    remarks: '',
    invoice_number: ''
  });

  useEffect(() => {
    if (initialData) {
      // Format dates for input fields and handle null values
      const formattedData = {
        ...initialData,
        supplier_name: initialData.supplier_name || '',
        supplier_phone: initialData.supplier_phone || '',
        supplier_address: initialData.supplier_address || '',
        driver_name: initialData.driver_name || '',
        vehicle_id: initialData.vehicle_id || '',
        total_weight: initialData.total_weight || '',
        number_of_chickens: initialData.number_of_chickens || 0,
        damage_losses: initialData.damage_losses || '',
        price_per_kg: initialData.price_per_kg || '',
        transportation_price: initialData.transportation_price || '',
        net_weight: initialData.net_weight || '',
        average_weight: initialData.average_weight || '',
        paid_amount: initialData.paid_amount || 0,
        payment_status: initialData.payment_status || 'غير مدفوع',
        shipment_date: initialData.shipment_date ? new Date(initialData.shipment_date).toISOString().split('T')[0] : '',
        expected_delivery_date: initialData.expected_delivery_date ? new Date(initialData.expected_delivery_date).toISOString().split('T')[0] : '',
        actual_delivery_date: initialData.actual_delivery_date ? new Date(initialData.actual_delivery_date).toISOString().split('T')[0] : '',
        remarks: initialData.remarks || '',
        invoice_number: initialData.invoice_number || ''
      };
      setFormData(formattedData);
    }
  }, [initialData]);

  // Calculate average weight when form data changes
  useEffect(() => {
    const totalWeight = parseFloat(formData.total_weight || 0);
    const chickens = parseFloat(formData.number_of_chickens || 0);
    const avgWeight = chickens > 0 ? totalWeight / chickens : 0;
    
    setFormData(prev => ({
      ...prev,
      average_weight: Math.round(avgWeight * 100) / 100
    }));
  }, [formData.total_weight, formData.number_of_chickens]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Update payment status when paid amount changes
    if (name === 'paid_amount') {
      const totalAmount = calculateTotalAmount(); // Only product amount
      const paidAmount = parseFloat(value) || 0;
      
      if (paidAmount === 0) {
        setFormData(prev => ({ ...prev, payment_status: 'غير مدفوع' }));
      } else if (paidAmount < totalAmount) {
        setFormData(prev => ({ ...prev, payment_status: 'مدفوع جزئياً' }));
      } else {
        setFormData(prev => ({ ...prev, payment_status: 'مدفوع بالكامل' }));
      }
    }

    // Auto-calculate average weight when relevant fields change
    if (['total_weight', 'number_of_chickens'].includes(name)) {
      const totalWeight = parseFloat(formData.total_weight || 0);
      const chickens = parseFloat(formData.number_of_chickens || 0);
      const avgWeight = chickens > 0 ? totalWeight / chickens : 0;
      
      setFormData(prev => ({
        ...prev,
        average_weight: Math.round(avgWeight * 100) / 100
      }));
    }
  };

  const handlePaymentStatusChange = (e) => {
    const status = e.target.value;
    setFormData(prev => ({ ...prev, payment_status: status }));

    const totalAmount = calculateTotalAmount(); // Only product amount
    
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

  const calculateNetWeight = () => {
    return parseFloat(formData.total_weight) - parseFloat(formData.damage_losses);
  };

  const calculateAverageWeight = () => {
    const totalWeight = parseFloat(formData.total_weight) || 0;
    const chickens = parseFloat(formData.number_of_chickens);
    const avgWeight = chickens > 0 ? totalWeight / chickens : 0;
    return Math.round(avgWeight * 100) / 100; // Round to 2 decimal places
  };

  const calculateTotalAmount = () => {
    const netWeight = calculateNetWeight();
    const pricePerKg = parseFloat(formData.price_per_kg);
    return netWeight * pricePerKg; // Only calculate based on net weight and price per kg
  };

  const calculateTransportationCost = () => {
    return parseFloat(formData.transportation_price) || 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.supplier_name?.trim()) {
      alert('يرجى إدخال اسم صاحب الحقل');
      return;
    }

    if (!formData.driver_name?.trim()) {
      alert('يرجى إدخال اسم السائق');
      return;
    }

    if (!formData.vehicle_id?.trim()) {
      alert('يرجى إدخال عنوان المورد');
      return;
    }

    if (!formData.total_weight || formData.total_weight <= 0) {
      alert('يرجى إدخال وزن إجمالي صحيح');
      return;
    }

    if (!formData.number_of_chickens || formData.number_of_chickens <= 0) {
      alert('يرجى إدخال عدد دجاج صحيح');
      return;
    }

    if (!formData.price_per_kg || formData.price_per_kg <= 0) {
      alert('يرجى إدخال سعر صحيح للكيلو');
      return;
    }

    const shipmentData = {
      ...formData,
      net_weight: calculateNetWeight(),
      average_weight: calculateAverageWeight(),
      total_amount: calculateTotalAmount() // Only product amount, not including transportation
    };

    onSubmit(shipmentData);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <h2 className="text-lg font-semibold mb-4">
        {initialData ? 'تعديل الشحنة' : 'إضافة شحنة جديدة'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Supplier and Driver */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">صاحب الحقل:</label>
            <input
              type="text"
              name="supplier_name"
              value={formData.supplier_name}
              onChange={handleChange}
              className="input-field"
              placeholder="اسم صاحب الحقل"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">السائق:</label>
            <input
              type="text"
              name="driver_name"
              value={formData.driver_name}
              onChange={handleChange}
              className="input-field"
              placeholder="اسم السائق"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">عنوان المورد:</label>
            <input
              type="text"
              name="vehicle_id"
              value={formData.vehicle_id}
              onChange={handleChange}
              className="input-field"
              placeholder="عنوان المورد"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ الشحنة:</label>
            <input
              type="date"
              name="shipment_date"
              value={formData.shipment_date}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
        </div>

        {/* Weight and Chickens */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الوزن الإجمالي (كجم):</label>
            <input
              type="number"
              step="0.01"
              name="total_weight"
              value={formData.total_weight}
              onChange={handleChange}
              className="input-field"
              placeholder="0.00"
              min="0"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">عدد الدجاج:</label>
            <input
              type="number"
              name="number_of_chickens"
              value={formData.number_of_chickens}
              onChange={handleChange}
              className="input-field"
              placeholder="0"
              min="0"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">وزن الهلاك (كجم):</label>
            <input
              type="number"
              step="0.01"
              name="damage_losses"
              value={formData.damage_losses}
              onChange={handleChange}
              className="input-field"
              placeholder="0.00"
              min="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">متوسط الوزن:</label>
            <div className="input-field bg-gray-50 text-center">
              {(formData.average_weight || calculateAverageWeight()).toFixed(2)} كجم
            </div>
          </div>
        </div>

        {/* Net Weight and Price */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الوزن الصافي:</label>
            <div className="input-field bg-gray-50 text-center">
              {calculateNetWeight().toFixed(2)} كجم
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">السعر/كجم (د.ع):</label>
            <input
              type="number"
              step="0.01"
              name="price_per_kg"
              value={formData.price_per_kg}
              onChange={handleChange}
              className="input-field"
              placeholder="0.00"
              min="0"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">سعر النقل (د.ع):</label>
            <input
              type="number"
              step="0.01"
              name="transportation_price"
              value={formData.transportation_price}
              onChange={handleChange}
              className="input-field"
              placeholder="0.00"
              min="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">مبلغ المنتج:</label>
            <div className="input-field bg-gray-50 text-center font-bold text-blue-600">
              {calculateTotalAmount().toLocaleString()} د.ع
            </div>
          </div>
        </div>

        {/* Transportation Cost */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">تكلفة النقل:</label>
            <div className="input-field bg-gray-50 text-center font-bold text-orange-600">
              {calculateTransportationCost().toLocaleString()} د.ع
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">المبلغ الإجمالي:</label>
            <div className="input-field bg-gray-50 text-center font-bold text-green-600">
              {(calculateTotalAmount() + calculateTransportationCost()).toLocaleString()} د.ع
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
              className={`input-field ${formData.payment_status === 'غير مدفوع' ? 'bg-gray-100' : ''}`}
              placeholder="0.00"
              disabled={formData.payment_status === 'غير مدفوع'}
              required
            />
          </div>
        </div>

        {/* Remarks */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">ملاحظات:</label>
          <textarea
            name="remarks"
            value={formData.remarks}
            onChange={handleChange}
            rows="3"
            className="input-field"
            placeholder="ملاحظات إضافية..."
          />
        </div>

        {/* Form Actions */}
        <div className="flex gap-4 pt-4">
          <button type="submit" className="btn-primary flex-1">
            {initialData ? 'تحديث الشحنة' : 'إضافة الشحنة'}
          </button>
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
};

export default ShipmentsForm;
