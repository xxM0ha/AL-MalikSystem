import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { inventoryAPI } from '../services/api';
import { Trash2 } from 'lucide-react';

const CustomItemManager = ({ onClose, onCustomItemAdded }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    piece_weight: 0.5,
    pieces_per_packet: 1
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const queryClient = useQueryClient();

  // Fetch existing custom items
  const { data: customItemsData, isLoading } = useQuery(
    'custom-inventory-items',
    () => inventoryAPI.getCustomItems().then(res => res.data),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  // Ensure custom items is always an array
  const customItems = Array.isArray(customItemsData) ? customItemsData : [];

  // Create custom item mutation
  const createCustomItemMutation = useMutation(
    (customItemData) => inventoryAPI.createCustomItem(customItemData),
    {
      onSuccess: (response) => {
        console.log('✅ Custom item created successfully:', response.data);
        queryClient.invalidateQueries('custom-inventory-items');
        setFormData({ name: '', description: '', piece_weight: 0.5, pieces_per_packet: 1 });
        setIsSubmitting(false);
        
        // Notify parent component that a custom item was added
        if (onCustomItemAdded) {
          onCustomItemAdded(response.data);
        }
        
        alert('تم إضافة المنتج المخصص بنجاح');
      },
      onError: (error) => {
        console.error('Error creating custom item:', error);
        setIsSubmitting(false);
        
        let errorMessage = 'حدث خطأ أثناء إضافة المنتج المخصص';
        if (error.response?.data) {
          if (typeof error.response.data === 'object') {
            errorMessage = Object.entries(error.response.data)
              .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
              .join('\n');
          } else {
            errorMessage = error.response.data;
          }
        }
        alert(errorMessage);
      },
    }
  );

  // Delete custom item mutation
  const deleteCustomItemMutation = useMutation(
    (customItemId) => inventoryAPI.deleteCustomItem(customItemId),
    {
      onSuccess: (response) => {
        console.log('✅ Custom item deleted/deactivated successfully:', response);
        queryClient.invalidateQueries('custom-inventory-items');
        alert('تم حذف/إلغاء تفعيل المنتج المخصص بنجاح');
      },
      onError: (error) => {
        console.error('Error deleting custom item:', error);
        
        let errorMessage = 'حدث خطأ أثناء حذف المنتج المخصص';
        
        // Check for ProtectedError (custom item has related inventory)
        if (error.response?.status === 400 || error.response?.status === 409) {
          const errorData = error.response?.data;
          if (errorData && typeof errorData === 'object') {
            if (errorData.detail && errorData.detail.includes('ProtectedError')) {
              errorMessage = 'تم إلغاء تفعيل المنتج المخصص بدلاً من حذفه لأنه مستخدم في مخزون موجود.';
            } else {
              errorMessage = Object.entries(errorData)
                .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
                .join('\n');
            }
          } else if (typeof errorData === 'string') {
            if (errorData.includes('ProtectedError') || errorData.includes('referenced through protected foreign keys')) {
              errorMessage = 'تم إلغاء تفعيل المنتج المخصص بدلاً من حذفه لأنه مستخدم في مخزون موجود.';
            } else {
              errorMessage = errorData;
            }
          }
        } else if (error.response?.data) {
          if (typeof error.response.data === 'object') {
            errorMessage = Object.entries(error.response.data)
              .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
              .join('\n');
          } else {
            errorMessage = error.response.data;
          }
        }
        
        alert(errorMessage);
      },
    }
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name || formData.name.trim() === '') {
      alert('يرجى إدخال اسم المنتج المخصص');
      return;
    }

    setIsSubmitting(true);
    
    const customItemData = {
      name: formData.name.trim(),
      description: formData.description.trim() || '',
      piece_weight: parseFloat(formData.piece_weight),
      pieces_per_packet: parseInt(formData.pieces_per_packet)
    };

    console.log('🔍 Creating custom item:', customItemData);
    createCustomItemMutation.mutate(customItemData);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleDeleteCustomItem = (customItemId, customItemName) => {
    if (window.confirm(`هل أنت متأكد من حذف المنتج المخصص "${customItemName}"؟`)) {
      deleteCustomItemMutation.mutate(customItemId);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-800">إدارة المنتجات المخصصة</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        {/* Add New Custom Item Form */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-700 mb-3">إضافة منتج مخصص جديد</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                اسم المنتج المخصص:
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="أدخل اسم المنتج المخصص"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                الوصف (اختياري):
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="وصف المنتج المخصص"
                rows="3"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  وزن القطعة (كيلو):
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="piece_weight"
                  value={formData.piece_weight}
                  onChange={handleChange}
                  placeholder="0.50"
                  min="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  عدد القطع في الكرتون:
                </label>
                <input
                  type="number"
                  name="pieces_per_packet"
                  value={formData.pieces_per_packet}
                  onChange={handleChange}
                  placeholder="1"
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 space-x-reverse">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'جاري الإضافة...' : 'إضافة المنتج المخصص'}
              </button>
            </div>
          </form>
        </div>

        {/* Existing Custom Items List */}
        <div>
          <h3 className="text-lg font-medium text-gray-700 mb-3">المنتجات المخصصة الموجودة</h3>
          {isLoading ? (
            <div className="text-center py-4 text-gray-500">جاري التحميل...</div>
          ) : customItems.length === 0 ? (
            <div className="text-center py-4 text-gray-500">لا توجد منتجات مخصصة حالياً</div>
          ) : (
            <div className="max-h-60 overflow-y-auto">
              {customItems.map(customItem => (
                <div
                  key={customItem.id}
                  className="flex justify-between items-center p-3 border border-gray-200 rounded-lg mb-2"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div className="font-medium text-gray-800">{customItem.name}</div>
                      {customItem.inventory_count > 0 && (
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                          {customItem.inventory_count} مخزون
                        </span>
                      )}
                    </div>
                                         {customItem.description && (
                       <div className="text-sm text-gray-600">{customItem.description}</div>
                     )}
                     <div className="text-sm text-gray-500">
                       {customItem.piece_weight} كيلو × {customItem.pieces_per_packet} قطعة
                     </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs text-gray-500">
                      {customItem.is_active ? 'نشط' : 'غير نشط'}
                    </div>
                    <button
                      onClick={() => handleDeleteCustomItem(customItem.id, customItem.name)}
                      disabled={deleteCustomItemMutation.isLoading}
                      className="p-1 text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                      title={customItem.inventory_count > 0 
                        ? `حذف المنتج المخصص (سيتم إلغاء تفعيله إذا كان مستخدماً في ${customItem.inventory_count} مخزون)` 
                        : 'حذف المنتج المخصص'
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomItemManager;
