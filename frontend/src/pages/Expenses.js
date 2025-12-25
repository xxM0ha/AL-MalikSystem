import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { Plus, Settings, X, Printer, Download } from 'lucide-react';
import { expensesAPI } from '../services/api';
import ExpensesForm from '../components/ExpensesForm';
import ExpensesPrintModal from '../components/ExpensesPrintModal';
import { formatCurrency } from '../utils/formatters';
import printService from '../services/printService';
import { toast } from 'react-hot-toast';

const Expenses = () => {
  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [receiptFilter, setReceiptFilter] = useState('');
  const [createdByFilter, setCreatedByFilter] = useState('');
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  const queryClient = useQueryClient();

  // Check if any filters are active
  const hasActiveFilters = selectedCategory || dateFilter || fromDate || toDate || minAmount || maxAmount || searchTerm || receiptFilter || createdByFilter;

  // Available columns configuration
  const availableColumns = {
    description: { label: 'الوصف', key: 'description' },
    category_name: { label: 'الفئة', key: 'category_name' },
    amount: { label: 'المبلغ', key: 'amount' },
    expense_date: { label: 'تاريخ المصروف', key: 'expense_date' },
    remarks: { label: 'ملاحظات', key: 'remarks' },
    receipt_number: { label: 'رقم الإيصال', key: 'receipt_number' },
    created_by_name: { label: 'أنشئ بواسطة', key: 'created_by_name' },
    created_date: { label: 'تاريخ الإنشاء', key: 'created_date' },
    updated_date: { label: 'تاريخ التحديث', key: 'updated_date' }
  };

  // Load saved column preferences from localStorage
  const [selectedColumns, setSelectedColumns] = useState(() => {
    const saved = localStorage.getItem('expensesTableColumns');
    if (saved) {
      return JSON.parse(saved);
    }
    // Default columns
    return {
      description: true,
      category_name: true,
      amount: true,
      expense_date: true,
      remarks: true,
      receipt_number: true
    };
  });

  // Save column preferences to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('expensesTableColumns', JSON.stringify(selectedColumns));
  }, [selectedColumns]);

  // Get active columns (only selected ones)
  const activeColumns = Object.keys(availableColumns).filter(key => selectedColumns[key]);

  // Fetch expenses with filters
  const { data: expensesData, isLoading, error } = useQuery(
    ['expenses', selectedCategory, dateFilter, fromDate, toDate, minAmount, maxAmount, searchTerm, receiptFilter, createdByFilter],
    () => {
      const params = {};
      if (selectedCategory) params.category = selectedCategory;
      if (dateFilter) params.expense_date = dateFilter;
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;
      if (minAmount) params.min_amount = minAmount;
      if (maxAmount) params.max_amount = maxAmount;
      if (searchTerm) params.search = searchTerm;
      if (receiptFilter) params.receipt_number = receiptFilter;
      if (createdByFilter) params.created_by = createdByFilter;
      return expensesAPI.getExpenses(params);
    },
    {
      select: (response) => {
        console.log('Expenses API response:', response);
        console.log('Expenses data:', response.data);
        // Handle paginated response - return the results array
        return response.data.results || response.data;
      },
      refetchOnWindowFocus: true,
      refetchInterval: 30000, // Refetch every 30 seconds
      staleTime: 10000, // Consider data stale after 10 seconds
    }
  );

  // Ensure expenses is always an array
  const expenses = Array.isArray(expensesData) ? expensesData : [];

  // Fetch categories for filter
  const { data: categoriesData = [] } = useQuery(
    'expense-categories',
    () => expensesAPI.getCategories().then(res => res.data),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  // Ensure categories is always an array
  const categories = Array.isArray(categoriesData) ? categoriesData : [];

  // Fetch summary data
  const { data: summary = {} } = useQuery(
    ['expenses-summary', selectedCategory, dateFilter, fromDate, toDate, minAmount, maxAmount, searchTerm, receiptFilter, createdByFilter],
    () => {
      const params = {};
      if (selectedCategory) params.category = selectedCategory;
      if (dateFilter) params.expense_date = dateFilter;
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;
      if (minAmount) params.min_amount = minAmount;
      if (maxAmount) params.max_amount = maxAmount;
      if (searchTerm) params.search = searchTerm;
      if (receiptFilter) params.receipt_number = receiptFilter;
      if (createdByFilter) params.created_by = createdByFilter;
      return expensesAPI.summary(params).then(res => res.data);
    },
    {
      refetchOnWindowFocus: true,
      refetchInterval: 30000, // Refetch every 30 seconds
      staleTime: 10000, // Consider data stale after 10 seconds
    }
  );

  // Create expense mutation
  const createExpenseMutation = useMutation(
    (expenseData) => expensesAPI.createExpense(expenseData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('expenses');
        queryClient.invalidateQueries('expenses-summary');
        queryClient.invalidateQueries('expense-categories');
        setShowForm(false);
        setEditingExpense(null);
      },
      onError: (error) => {
        console.error('Error creating expense:', error);
        console.error('Error response:', error.response?.data);
        console.error('Error status:', error.response?.status);
        
        // Show more detailed error message
        let errorMessage = 'حدث خطأ أثناء إضافة المصروف';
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

  // Update expense mutation
  const updateExpenseMutation = useMutation(
    ({ id, data }) => expensesAPI.updateExpense(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('expenses');
        queryClient.invalidateQueries('expenses-summary');
        setShowForm(false);
        setEditingExpense(null);
      },
      onError: (error) => {
        console.error('Error updating expense:', error);
        alert('حدث خطأ أثناء تحديث المصروف');
      },
    }
  );

  // Delete expense mutation
  const deleteExpenseMutation = useMutation(
    (id) => expensesAPI.deleteExpense(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('expenses');
        queryClient.invalidateQueries('expenses-summary');
      },
      onError: (error) => {
        console.error('Error deleting expense:', error);
        alert('حدث خطأ أثناء حذف المصروف');
      },
    }
  );

  const handleSubmit = (expenseData) => {
    if (editingExpense) {
      updateExpenseMutation.mutate({ id: editingExpense.id, data: expenseData });
    } else {
      createExpenseMutation.mutate(expenseData);
    }
  };

  const handleEdit = (expense) => {
    setEditingExpense(expense);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المصروف؟')) {
      deleteExpenseMutation.mutate(id);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingExpense(null);
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setDateFilter('');
    setFromDate('');
    setToDate('');
    setMinAmount('');
    setMaxAmount('');
    setSearchTerm('');
    setReceiptFilter('');
    setCreatedByFilter('');
  };

  // Export functions
  const handlePrint = (printData) => {
    printService.print(printData);
  };

  const handleExportToWord = async (printData) => {
    try {
      // Check if this is a custom Word file export
      if (printData.customWordFile) {
        await printService.processCustomWordTemplate(printData);
      } else {
        await printService.exportToWord(printData);
      }
      toast.success('تم تصدير التقرير إلى Word بنجاح');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('حدث خطأ أثناء تصدير الملف إلى Word');
    }
  };

  // Column management functions
  const handleColumnToggle = (columnKey) => {
    setSelectedColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey]
    }));
  };

  const resetToDefault = () => {
    setSelectedColumns({
      description: true,
      category_name: true,
      amount: true,
      expense_date: true,
      remarks: true,
      receipt_number: true
    });
  };

  // Render cell value based on column type
  const renderCellValue = (expense, columnKey) => {
    const value = expense[columnKey];
    
    switch (columnKey) {
      case 'amount':
        return formatCurrency(value);
      
      case 'expense_date':
      case 'created_date':
      case 'updated_date':
        return value ? new Date(value).toLocaleDateString('en-US') : '-';
      
      case 'remarks':
      case 'receipt_number':
        return value || '-';
      
      default:
        return value || '-';
    }
  };

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          حدث خطأ في تحميل البيانات: {error.message}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">إدارة المصروفات</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowColumnSelector(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            <Settings size={16} />
            إعدادات الأعمدة
          </button>
          <button
            onClick={() => setShowPrintModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <Printer size={16} />
            طباعة
          </button>
          <button
            onClick={() => setShowPrintModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            <Download size={16} />
            تصدير Word
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus size={16} />
            إضافة مصروف جديد
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className={`bg-white rounded-lg shadow p-6 ${hasActiveFilters ? 'ring-2 ring-blue-200' : ''}`}>
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-semibold text-gray-700">إجمالي المصروفات</h3>
            {hasActiveFilters && (
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                مفلتر
              </span>
            )}
          </div>
          <p className="text-2xl font-bold text-red-600">
            {formatCurrency(summary.total_amount || 0)}
          </p>
          {hasActiveFilters && (
            <p className="text-xs text-gray-500 mt-1">
              بناءً على الفلاتر المطبقة
            </p>
          )}
        </div>
        <div className={`bg-white rounded-lg shadow p-6 ${hasActiveFilters ? 'ring-2 ring-blue-200' : ''}`}>
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-semibold text-gray-700">عدد المصروفات</h3>
            {hasActiveFilters && (
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                مفلتر
              </span>
            )}
          </div>
          <p className="text-2xl font-bold text-blue-600">
            {summary.expenses_count || 0}
          </p>
          {hasActiveFilters && (
            <p className="text-xs text-gray-500 mt-1">
              بناءً على الفلاتر المطبقة
            </p>
          )}
        </div>
        <div className={`bg-white rounded-lg shadow p-6 ${hasActiveFilters ? 'ring-2 ring-blue-200' : ''}`}>
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-semibold text-gray-700">الفئات المستخدمة</h3>
            {hasActiveFilters && (
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                مفلتر
              </span>
            )}
          </div>
          <p className="text-2xl font-bold text-green-600">
            {summary.category_totals?.length || 0}
          </p>
          {hasActiveFilters && (
            <p className="text-xs text-gray-500 mt-1">
              بناءً على الفلاتر المطبقة
            </p>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-800">فلاتر المصروفات</h3>
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className="px-4 py-2 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            {showAdvancedFilters ? 'إخفاء الفلاتر المتقدمة' : 'إظهار الفلاتر المتقدمة'}
          </button>
        </div>
        
        {/* Basic Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              تصفية حسب الفئة:
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="input-field"
            >
              <option value="">جميع الفئات</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              تصفية حسب التاريخ:
            </label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              البحث في الوصف:
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث في وصف المصروف..."
              className="input-field"
            />
          </div>
        </div>

        {/* Advanced Filters */}
        {showAdvancedFilters && (
          <div className="border-t pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  من تاريخ:
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  إلى تاريخ:
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الحد الأدنى للمبلغ:
                </label>
                <input
                  type="number"
                  value={minAmount}
                  onChange={(e) => setMinAmount(e.target.value)}
                  placeholder="0"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الحد الأقصى للمبلغ:
                </label>
                <input
                  type="number"
                  value={maxAmount}
                  onChange={(e) => setMaxAmount(e.target.value)}
                  placeholder="999999"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  رقم الإيصال:
                </label>
                <input
                  type="text"
                  value={receiptFilter}
                  onChange={(e) => setReceiptFilter(e.target.value)}
                  placeholder="ابحث برقم الإيصال..."
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  أنشئ بواسطة:
                </label>
                <input
                  type="text"
                  value={createdByFilter}
                  onChange={(e) => setCreatedByFilter(e.target.value)}
                  placeholder="ابحث بالمستخدم..."
                  className="input-field"
                />
              </div>
            </div>
          </div>
        )}

        {/* Filter Actions */}
        <div className="flex justify-between items-center mt-4 pt-4 border-t">
          <div className="flex gap-2">
            <button
              onClick={clearFilters}
              className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              مسح جميع الفلاتر
            </button>
            <button
              onClick={() => {
                setFromDate('');
                setToDate('');
                setMinAmount('');
                setMaxAmount('');
                setSearchTerm('');
                setReceiptFilter('');
                setCreatedByFilter('');
              }}
              className="px-4 py-2 text-orange-600 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors"
            >
              مسح الفلاتر المتقدمة فقط
            </button>
          </div>
          <div className="text-sm text-gray-500">
            {expenses.length} مصروف معروض
          </div>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <ExpensesForm
          onSubmit={handleSubmit}
          initialData={editingExpense}
          onCancel={handleCancel}
        />
      )}

      {/* Expenses List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">قائمة المصروفات</h2>
        </div>
        
        {isLoading ? (
          <div className="p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">جاري التحميل...</p>
          </div>
        ) : expenses.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            لا توجد مصروفات لعرضها
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {activeColumns.map(columnKey => (
                    <th key={columnKey} className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {availableColumns[columnKey].label}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {expenses && Array.isArray(expenses) ? expenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-gray-50">
                    {activeColumns.map(columnKey => (
                      <td key={columnKey} className="px-4 py-3 text-sm text-gray-900">
                        {columnKey === 'category_name' ? (
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                            {renderCellValue(expense, columnKey)}
                          </span>
                        ) : (
                          renderCellValue(expense, columnKey)
                        )}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(expense)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          تعديل
                        </button>
                        <button
                          onClick={() => handleDelete(expense.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={activeColumns.length + 1} className="px-4 py-8 text-center text-gray-500">
                      لا توجد مصروفات لعرضها
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Category Summary */}
      {summary.category_totals && summary.category_totals.length > 0 && (
        <div className="mt-6 bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800">ملخص الفئات</h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {summary.category_totals.map((category, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800">{category.category__name}</h3>
                  <p className="text-lg font-bold text-red-600">
                    {formatCurrency(category.total)}
                  </p>
                  <p className="text-sm text-gray-600">{category.count} مصروف</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Column Selector Modal */}
      {showColumnSelector && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-h-96 overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">إعدادات الأعمدة</h3>
              <button
                onClick={() => setShowColumnSelector(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-2 mb-4">
              {Object.entries(availableColumns).map(([key, column]) => (
                <label key={key} className="flex items-center space-x-3 space-x-reverse">
                  <input
                    type="checkbox"
                    checked={selectedColumns[key] || false}
                    onChange={() => handleColumnToggle(key)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">{column.label}</span>
                </label>
              ))}
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={resetToDefault}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
              >
                إعادة تعيين
              </button>
              <button
                onClick={() => setShowColumnSelector(false)}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                حفظ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Modal */}
      <ExpensesPrintModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        expenses={expenses}
        onPrint={handlePrint}
        onExportToWord={handleExportToWord}
      />
    </div>
  );
};

export default Expenses;
 