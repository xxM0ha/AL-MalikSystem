import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { expensesAPI } from '../services/api';
import { Trash2 } from 'lucide-react';

const CategoryManager = ({ onClose, onCategoryAdded }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const queryClient = useQueryClient();

  // Fetch existing categories
  const { data: categoriesData, isLoading } = useQuery(
    'expense-categories',
    () => expensesAPI.getCategories().then(res => res.data),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  // Ensure categories is always an array
  const categories = Array.isArray(categoriesData) ? categoriesData : [];

  // Create category mutation
  const createCategoryMutation = useMutation(
    (categoryData) => expensesAPI.createCategory(categoryData),
    {
      onSuccess: (response) => {
        console.log('✅ Category created successfully:', response.data);
        queryClient.invalidateQueries('expense-categories');
        setFormData({ name: '', description: '' });
        setIsSubmitting(false);
        
        // Notify parent component that a category was added
        if (onCategoryAdded) {
          onCategoryAdded(response.data);
        }
        
        alert('تم إضافة الفئة بنجاح');
      },
      onError: (error) => {
        console.error('Error creating category:', error);
        setIsSubmitting(false);
        
        let errorMessage = 'حدث خطأ أثناء إضافة الفئة';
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

  // Delete category mutation
  const deleteCategoryMutation = useMutation(
    (categoryId) => expensesAPI.deleteCategory(categoryId),
    {
      onSuccess: (response) => {
        console.log('✅ Category deleted/deactivated successfully:', response);
        queryClient.invalidateQueries('expense-categories');
        alert('تم حذف/إلغاء تفعيل الفئة بنجاح');
      },
      onError: (error) => {
        console.error('Error deleting category:', error);
        
        let errorMessage = 'حدث خطأ أثناء حذف الفئة';
        
        // Check for ProtectedError (category has related expenses)
        if (error.response?.status === 400 || error.response?.status === 409) {
          const errorData = error.response?.data;
          if (errorData && typeof errorData === 'object') {
            if (errorData.detail && errorData.detail.includes('ProtectedError')) {
              errorMessage = 'تم إلغاء تفعيل الفئة بدلاً من حذفها لأنها مستخدمة في مصروفات موجودة.';
            } else {
              errorMessage = Object.entries(errorData)
                .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
                .join('\n');
            }
          } else if (typeof errorData === 'string') {
            if (errorData.includes('ProtectedError') || errorData.includes('referenced through protected foreign keys')) {
              errorMessage = 'تم إلغاء تفعيل الفئة بدلاً من حذفها لأنها مستخدمة في مصروفات موجودة.';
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
      alert('يرجى إدخال اسم الفئة');
      return;
    }

    setIsSubmitting(true);
    
    const categoryData = {
      name: formData.name.trim(),
      description: formData.description.trim() || ''
    };

    console.log('🔍 Creating category:', categoryData);
    createCategoryMutation.mutate(categoryData);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleDeleteCategory = (categoryId, categoryName) => {
    if (window.confirm(`هل أنت متأكد من حذف الفئة "${categoryName}"؟`)) {
      deleteCategoryMutation.mutate(categoryId);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-800">إدارة فئات المصروفات</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        {/* Add New Category Form */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-700 mb-3">إضافة فئة جديدة</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                اسم الفئة:
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="أدخل اسم الفئة"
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
                placeholder="وصف الفئة"
                rows="3"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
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
                {isSubmitting ? 'جاري الإضافة...' : 'إضافة الفئة'}
              </button>
            </div>
          </form>
        </div>

        {/* Existing Categories List */}
        <div>
          <h3 className="text-lg font-medium text-gray-700 mb-3">الفئات الموجودة</h3>
          {isLoading ? (
            <div className="text-center py-4 text-gray-500">جاري التحميل...</div>
          ) : categories.length === 0 ? (
            <div className="text-center py-4 text-gray-500">لا توجد فئات حالياً</div>
          ) : (
            <div className="max-h-60 overflow-y-auto">
              {categories.map(category => (
                <div
                  key={category.id}
                  className="flex justify-between items-center p-3 border border-gray-200 rounded-lg mb-2"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div className="font-medium text-gray-800">{category.name}</div>
                      {category.expense_count > 0 && (
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                          {category.expense_count} مصروف
                        </span>
                      )}
                    </div>
                    {category.description && (
                      <div className="text-sm text-gray-600">{category.description}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs text-gray-500">
                      {category.is_active ? 'نشط' : 'غير نشط'}
                    </div>
                    <button
                      onClick={() => handleDeleteCategory(category.id, category.name)}
                      disabled={deleteCategoryMutation.isLoading}
                      className="p-1 text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                      title={category.expense_count > 0 
                        ? `حذف الفئة (سيتم إلغاء تفعيلها إذا كانت مستخدمة في ${category.expense_count} مصروف)` 
                        : 'حذف الفئة'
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

export default CategoryManager;
