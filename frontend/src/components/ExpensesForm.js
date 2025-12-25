import React, { useState, useEffect } from 'react';
import { useQuery } from 'react-query';
import { expensesAPI } from '../services/api';
import CategoryManager from './CategoryManager';

const ExpensesForm = ({ onSubmit, initialData, onCancel }) => {
  const [formData, setFormData] = useState({
    description: '',
    category: '',
    amount: 0,
    expense_date: new Date().toISOString().split('T')[0],
    remarks: '',
    receipt_number: ''
  });

  const [showCategoryManager, setShowCategoryManager] = useState(false);

  // Fetch categories from API
  const { data: categoriesData = [], isLoading: categoriesLoading } = useQuery(
    'expense-categories',
    () => expensesAPI.getCategories().then(res => res.data),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  // Ensure categories is always an array
  const categories = Array.isArray(categoriesData) ? categoriesData : [];

  useEffect(() => {
    if (initialData) {
      setFormData({
        description: initialData.description || '',
        category: initialData.category || '',
        amount: initialData.amount || 0,
        expense_date: initialData.expense_date || new Date().toISOString().split('T')[0],
        remarks: initialData.remarks || '',
        receipt_number: initialData.receipt_number || ''
      });
    }
  }, [initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCategoryAdded = (newCategory) => {
    // Refresh categories list and optionally select the new category
    console.log('New category added:', newCategory);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.category || formData.category === '') {
      alert('يرجى اختيار فئة المصروف');
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      alert('يرجى إدخال مبلغ صحيح');
      return;
    }

    // Prepare expense data
    const expenseData = {
      description: formData.description,
      category: formData.category,
      amount: parseFloat(formData.amount) || 0,
      expense_date: formData.expense_date,
      remarks: formData.remarks || '',
      receipt_number: formData.receipt_number || ''
    };

    console.log('🔍 Submitting expense data:', expenseData);
    onSubmit(expenseData);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <h2 className="text-lg font-semibold mb-4">
        {initialData ? 'تعديل المصروف' : 'إضافة مصروف جديد'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Category Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              فئة المصروف:
            </label>
            <div className="space-y-2">
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="input-field"
                required
              >
                <option value="">اختر فئة المصروف</option>
                {categoriesLoading ? (
                  <option value="" disabled>جاري التحميل...</option>
                ) : (
                  categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                onClick={() => setShowCategoryManager(true)}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                + إضافة فئة جديدة
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              التاريخ:
            </label>
            <input
              type="date"
              name="expense_date"
              value={formData.expense_date}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
        </div>

        {/* Description and Amount */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              الوصف:
            </label>
            <input
              type="text"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="وصف المصروف"
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              المبلغ (دينار عراقي):
            </label>
            <input
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              placeholder="0"
              min="0"
              step="0.01"
              className="input-field"
              required
            />
          </div>
        </div>

        {/* Receipt Number */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            رقم الإيصال:
          </label>
          <input
            type="text"
            name="receipt_number"
            value={formData.receipt_number}
            onChange={handleChange}
            placeholder="رقم الإيصال"
            className="input-field"
          />
        </div>

        {/* Remarks */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            ملاحظات:
          </label>
          <textarea
            name="remarks"
            value={formData.remarks}
            onChange={handleChange}
            placeholder="ملاحظات إضافية"
            rows="3"
            className="input-field"
          />
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-3 space-x-reverse">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            إلغاء
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            disabled={categoriesLoading}
          >
            {initialData ? 'تحديث المصروف' : 'إضافة المصروف'}
          </button>
        </div>
      </form>

      {/* Category Manager Modal */}
      {showCategoryManager && (
        <CategoryManager
          onClose={() => setShowCategoryManager(false)}
          onCategoryAdded={handleCategoryAdded}
        />
      )}
    </div>
  );
};

export default ExpensesForm;
