import React, { useState, useEffect } from 'react';
import { useQuery } from 'react-query';
import { inventoryAPI } from '../services/api';
import CustomItemManager from './CustomItemManager';

const InventoryForm = ({ onSubmit, initialData, onCancel }) => {
  const isGroupedEdit = initialData?.is_grouped_edit;
  const [formData, setFormData] = useState({
    item_type: 'دجاج كامل',
    chicken_type: '0.8 kg',
    custom_item_name: '',
    piece_weight: 0.8, // Set default weight for chicken
    pieces_per_packet: 1, // Set default pieces per packet
    number_of_packets: 1,
    date: new Date().toISOString().split('T')[0],
    owner_type: 'الملك'
  });

  const [showCustomFields, setShowCustomFields] = useState(false);
  const [showCustomItemManager, setShowCustomItemManager] = useState(false);

  // Fetch custom items for dropdown
  const { data: customItemsData } = useQuery(
    'custom-inventory-items',
    () => inventoryAPI.getCustomItems().then(res => res.data),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  // Ensure custom items is always an array
  const customItems = Array.isArray(customItemsData) ? customItemsData : [];

  // Chicken types from C# app
  const chickenTypes = [
    '0.8 kg', '0.9 kg', '1.0 kg', '1.1 kg', '1.2 kg', '1.3 kg', '1.4 kg', '1.5 kg',
    '1.6 kg', '1.7 kg', '1.8 kg', '1.9 kg', '2.0 kg', 'أخرى - وزن مخصص'
  ];

  // Owner types
  const ownerTypes = ['الملك', 'الكفيل'];

  useEffect(() => {
    if (initialData) {
      const incomingDate = initialData.delivery_date || initialData.date;
      const normalizedDate = incomingDate
        ? String(incomingDate).slice(0, 10)
        : new Date().toISOString().split('T')[0];

      // Map backend data to frontend format
      const mappedData = {
        // Map item_type from backend to frontend
        item_type: initialData.item_type === 'chicken' ? 'دجاج كامل' : 'منتج مخصص',
        
        // Map chicken_type - only for chicken items, not custom items
        chicken_type: initialData.item_type === 'chicken' ? 
          (initialData.chicken_type === 'custom' ? 'أخرى - وزن مخصص' : initialData.chicken_type || '0.8 kg') : 
          '0.8 kg', // Default for custom items (won't be used)
        
        // Map custom item name - for custom items, use item_name
        custom_item_name: initialData.item_type === 'custom' ? 
          (initialData.custom_item_name || initialData.item_name || '') : '',
        
        // Map weights and pieces - use the correct values based on item type
        piece_weight: initialData.item_type === 'chicken' && initialData.chicken_type === 'custom' ? 
          initialData.custom_weight : 
          (initialData.piece_weight || parseFloat((initialData.item_name || '0.8').split(' ')[0]) || 0.8),
        
        pieces_per_packet: initialData.item_type === 'chicken' && initialData.chicken_type === 'custom' ? 
          initialData.custom_chicken_count : 
          (initialData.pieces_per_packet || 1),
        
        // Map other fields
        number_of_packets: initialData.number_of_packets || 1,
        owner_type: initialData.owner_type || 'الملك',
        date: normalizedDate
      };



      setFormData(prev => {
        const newFormData = {
          ...prev,
          ...mappedData
        };
        console.log('🔍 New Form Data:', newFormData);
        return newFormData;
      });

      const itemTypeVal = initialData.item_type;
      setShowCustomFields(itemTypeVal === 'منتج مخصص' || itemTypeVal === 'custom');
    }
  }, [initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Show/hide custom fields when item type changes
    if (name === 'item_type') {
      setShowCustomFields(value === 'منتج مخصص');
      // Only reset values if we're not editing (no initialData)
      if (!initialData) {
        if (value === 'دجاج كامل') {
          setFormData(prev => ({
            ...prev,
            custom_item_name: '',
            piece_weight: 0.8, // Set default weight for chicken
            pieces_per_packet: 1 // Set default pieces per packet
          }));
        } else if (value === 'منتج مخصص') {
          setFormData(prev => ({
            ...prev,
            piece_weight: 0.5, // Set default weight for custom items
            pieces_per_packet: 1 // Set default pieces per packet
          }));
        }
      }
    }

    // Auto-fill weight and count when custom item is selected
    if (name === 'custom_item_name' && value) {
      const selectedItem = customItems.find(item => item.name === value);
      if (selectedItem) {
        setFormData(prev => ({
          ...prev,
          piece_weight: selectedItem.piece_weight,
          pieces_per_packet: selectedItem.pieces_per_packet
        }));
      }
    }

    // Handle custom weight when chicken type is "أخرى - وزن مخصص"
    if (name === 'chicken_type' && value === 'أخرى - وزن مخصص') {
      // Only set default weight if we're not editing
      if (!initialData) {
        setFormData(prev => ({ ...prev, piece_weight: 1.0 }));
      }
    } else if (name === 'chicken_type' && value !== 'أخرى - وزن مخصص') {
      // Only set weight based on selected chicken type if we're not editing
      if (!initialData) {
        const weight = parseFloat(value.split(' ')[0]);
        setFormData(prev => ({ ...prev, piece_weight: weight }));
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (formData.item_type === 'دجاج كامل') {
      if (!formData.chicken_type) {
        alert('يرجى اختيار نوع الدجاج');
        return;
      }
    } else {
      if (!formData.custom_item_name.trim()) {
        alert('يرجى إدخال اسم المنتج');
        return;
      }
      if (formData.piece_weight <= 0) {
        alert('يرجى إدخال وزن صحيح للقطعة');
        return;
      }
      if (formData.pieces_per_packet <= 0) {
        alert('يرجى إدخال عدد صحيح للقطع في الكرتون');
        return;
      }
    }

    if (formData.number_of_packets <= 0) {
      alert('يرجى إدخال عدد صحيح للكراتين');
      return;
    }

    // Map frontend data to backend format
    const inventoryData = {
      // Map item_type from Arabic to English
      item_type: formData.item_type === 'دجاج كامل' ? 'chicken' : 'custom',
      
      // Map chicken_type - only for chicken items
      chicken_type: formData.item_type === 'دجاج كامل' ? 
        (formData.chicken_type === 'أخرى - وزن مخصص' ? 'custom' : formData.chicken_type) : 
        null, // Don't send chicken_type for custom items
      
      // Item name (required field) - use chicken_type for chicken, custom_item_name for custom products
      item_name: formData.item_type === 'دجاج كامل' ? formData.chicken_type : formData.custom_item_name,
      
      // Custom item name for custom products
      custom_item_name: formData.item_type === 'منتج مخصص' ? formData.custom_item_name : '',
      
      // Weight and pieces - ensure they have valid values
      piece_weight: formData.piece_weight > 0 ? formData.piece_weight : 
        (formData.item_type === 'دجاج كامل' ? parseFloat(formData.chicken_type.split(' ')[0]) : 0.5),
      pieces_per_packet: formData.pieces_per_packet > 0 ? formData.pieces_per_packet : 1,
      
      // Custom weight for custom chicken
      custom_weight: formData.chicken_type === 'أخرى - وزن مخصص' ? formData.piece_weight : null,
      custom_chicken_count: formData.chicken_type === 'أخرى - وزن مخصص' ? formData.pieces_per_packet : null,
      
      // Quantity and price
      number_of_packets: formData.number_of_packets,
      unit_price: formData.item_type === 'دجاج كامل' ? 
        (formData.chicken_type === 'أخرى - وزن مخصص' ? formData.piece_weight : parseFloat(formData.chicken_type.split(' ')[0])) : 
        formData.piece_weight * formData.pieces_per_packet,
      
      // Owner type
      owner_type: formData.owner_type,
      
      // Convert date to delivery_date
      delivery_date: formData.date
    };

    onSubmit(inventoryData);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <h2 className="text-lg font-semibold mb-4">
        {initialData ? 'تعديل المخزون' : 'إضافة مخزون جديد'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Grouped Edit Notification */}
        {isGroupedEdit && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="mr-3">
                <p className="text-sm text-blue-800">
                  <strong>تعديل المجموعة:</strong> أنت تقوم بتعديل مجموعة من العناصر المتشابهة. سيتم تطبيق التغييرات على جميع العناصر في المجموعة بنفس النسبة.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Item Type Selection */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">نوع المنتج:</label>
            <select
              name="item_type"
              value={formData.item_type}
              onChange={handleChange}
              className="input-field"
              required
            >
              <option value="دجاج كامل">دجاج كامل</option>
              <option value="منتج مخصص">منتج مخصص</option>
            </select>
          </div>
        </div>

        {/* Chicken Type or Custom Item Name */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {!showCustomFields ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">نوع الدجاج:</label>
              <select
                name="chicken_type"
                value={formData.chicken_type}
                onChange={handleChange}
                className="input-field"
                required
              >
                {chickenTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">اسم المنتج:</label>
              <div className="flex gap-2">
                <select
                  name="custom_item_name"
                  value={formData.custom_item_name}
                  onChange={handleChange}
                  className="input-field flex-1"
                  required={showCustomFields}
                >
                  <option value="">اختر منتج مخصص</option>
                  {customItems.map(item => (
                    <option key={item.id} value={item.name} data-weight={item.piece_weight} data-count={item.pieces_per_packet}>
                      {item.name} ({item.piece_weight} كيلو × {item.pieces_per_packet} قطعة)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowCustomItemManager(true)}
                  className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  إدارة المنتجات
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Custom Weight and Pieces (only for custom items) */}
        {showCustomFields && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الوزن (كيلو):</label>
              <input
                type="number"
                step="0.01"
                name="piece_weight"
                value={formData.piece_weight}
                onChange={handleChange}
                className="input-field"
                placeholder="0.00"
                min="0.01"
                required={showCustomFields}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">عدد القطع في الكرتون:</label>
              <input
                type="number"
                name="pieces_per_packet"
                value={formData.pieces_per_packet}
                onChange={handleChange}
                className="input-field"
                placeholder="0"
                min="1"
                required={showCustomFields}
              />
            </div>
          </div>
        )}

        {/* Custom Weight for Chicken (when "أخرى - وزن مخصص" is selected) */}
        {!showCustomFields && formData.chicken_type === 'أخرى - وزن مخصص' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الوزن المخصص (كيلو):</label>
              <input
                type="number"
                step="0.01"
                name="piece_weight"
                value={formData.piece_weight}
                onChange={handleChange}
                className="input-field"
                placeholder="0.00"
                min="0.01"
                required
              />
            </div>
          </div>
        )}

        {/* Number of Packets and Date */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">عدد الكراتين:</label>
            <input
              type="number"
              name="number_of_packets"
              value={formData.number_of_packets}
              onChange={handleChange}
              className="input-field"
              placeholder="1"
              min="1"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">التاريخ:</label>
            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
        </div>

        {/* Owner Type Selection */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">نوع المالك:</label>
            <select
              name="owner_type"
              value={formData.owner_type}
              onChange={handleChange}
              className="input-field"
              required
            >
              {ownerTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex gap-4 pt-4">
          <button type="submit" className="btn-primary flex-1">
            {initialData ? 'تحديث المخزون' : 'إضافة المخزون'}
          </button>
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            إلغاء
          </button>
        </div>
      </form>

      {/* Custom Item Manager Modal */}
      {showCustomItemManager && (
        <CustomItemManager
          onClose={() => setShowCustomItemManager(false)}
          onCustomItemAdded={(newCustomItem) => {
            // Update the form data with the newly added custom item
            setFormData(prev => ({
              ...prev,
              custom_item_name: newCustomItem.name
            }));
            setShowCustomItemManager(false);
          }}
        />
      )}
    </div>
  );
};

export default InventoryForm;
