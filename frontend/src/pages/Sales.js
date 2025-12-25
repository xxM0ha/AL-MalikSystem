import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';
import { Plus, Printer, Download, RefreshCw, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { salesAPI } from '../services/api';
import SalesForm from '../components/SalesForm';
import SalesPrintModal from '../components/SalesPrintModal';
import printService from '../services/printService';
import { formatCurrency } from '../utils/formatters';

const Sales = () => {
  const { isAuthenticated } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editingSale, setEditingSale] = useState(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showColumnSettings, setShowColumnSettings] = useState(false);
  const [filters, setFilters] = useState({
    customer: '',
    dateFrom: '',
    dateTo: '',
    status: '',
    paymentMethod: '',
    paymentStatus: ''  // Add payment status filter
  });
  // Load column settings from localStorage
  const loadColumnSettings = () => {
    const saved = localStorage.getItem('sales-column-settings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing saved column settings:', e);
      }
    }
    return {
      customer: true,
      productType: true,
      quantity: true,
      totalAmount: true,
      paidAmount: true,
      remainingAmount: true,
      paymentStatus: true,
      paymentMethod: true,
      date: true,
      actions: true
    };
  };

  const [columnSettings, setColumnSettings] = useState(loadColumnSettings);

  const queryClient = useQueryClient();

  const { data: salesData, isLoading, error } = useQuery(
    ['sales', filters], 
    () => salesAPI.getSales({
      status: filters.status || undefined,
      payment_method: filters.paymentMethod || undefined,
      search: filters.customer || undefined,
      from_date: filters.dateFrom || undefined,
      to_date: filters.dateTo || undefined,
      payment_status: filters.paymentStatus || undefined,
    }).then(res => {
      console.log('Sales API response:', res);
      console.log('Sales data:', res.data);
      // Handle paginated response - return the results array
      return res.data.results || res.data;
    }),
    {
      retry: 1,
      refetchOnWindowFocus: true,
      refetchInterval: 5000, // Refetch every 5 seconds to get fresh data
      staleTime: 0, // Consider data stale immediately
      onError: (error) => {
        console.error('Sales API error:', error);
      }
    }
  );

  // Ensure sales is always an array
  const sales = Array.isArray(salesData) ? salesData : [];
  
  const { data: summary = {} } = useQuery(
    ['sales-summary', filters], 
    () => salesAPI.summary({
      status: filters.status || undefined,
      from_date: filters.dateFrom || undefined,
      to_date: filters.dateTo || undefined,
    }).then(res => res.data),
    {
      retry: 1,
      refetchOnWindowFocus: true,
      refetchInterval: 5000, // Refetch every 5 seconds to get fresh data
      staleTime: 0, // Consider data stale immediately
      onError: (error) => {
        console.error('Sales summary API error:', error);
      }
    }
  );

  const createMutation = useMutation(
    (data) => salesAPI.createSale(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('sales');
        queryClient.invalidateQueries('sales-summary');
        toast.success('تم إضافة المبيعات بنجاح');
        setShowForm(false);
      },
      onError: (error) => {
        console.error('Create sale error:', error);
        toast.error('حدث خطأ أثناء إضافة المبيعات');
      }
    }
  );

  const updateMutation = useMutation(
    ({ id, data }) => salesAPI.updateSale(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('sales');
        queryClient.invalidateQueries('sales-summary');
        toast.success('تم تحديث المبيعات بنجاح');
        setEditingSale(null);
        setShowForm(false);
      },
      onError: (error) => {
        console.error('Update sale error:', error);
        toast.error('حدث خطأ أثناء تحديث المبيعات');
      }
    }
  );

  const deleteMutation = useMutation(
    (id) => salesAPI.deleteSale(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('sales');
        queryClient.invalidateQueries('sales-summary');
        toast.success('تم حذف المبيعات بنجاح');
      },
      onError: (error) => {
        console.error('Delete sale error:', error);
        toast.error('حدث خطأ أثناء حذف المبيعات');
      }
    }
  );

  // Check authentication after all hooks
  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-gray-600">يرجى تسجيل الدخول للوصول إلى هذه الصفحة</p>
        </div>
      </div>
    );
  }

  const handleSubmit = (formData) => {
    if (editingSale) {
      updateMutation.mutate({ id: editingSale.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (sale) => {
    setEditingSale(sale);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذا البيع؟')) {
      deleteMutation.mutate(id);
    }
  };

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

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      customer: '',
      dateFrom: '',
      dateTo: '',
      status: '',
      paymentMethod: ''
    });
  };

  const refreshData = () => {
    queryClient.invalidateQueries('sales');
    queryClient.invalidateQueries('sales-summary');
    toast.success('تم تحديث البيانات');
  };

  const toggleColumn = (columnKey) => {
    setColumnSettings(prev => {
      const newSettings = {
        ...prev,
        [columnKey]: !prev[columnKey]
      };
      // Save to localStorage
      localStorage.setItem('sales-column-settings', JSON.stringify(newSettings));
      return newSettings;
    });
  };

  const resetColumnSettings = () => {
    const defaultSettings = {
      customer: true,
      productType: true,
      quantity: true,
      totalAmount: true,
      paidAmount: true,
      remainingAmount: true,
      paymentStatus: true,
      paymentMethod: true,
      date: true,
      actions: true
    };
    setColumnSettings(defaultSettings);
    // Save to localStorage
    localStorage.setItem('sales-column-settings', JSON.stringify(defaultSettings));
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
        <h1 className="text-2xl font-bold text-gray-800">إدارة المبيعات</h1>
        <div className="flex gap-2">
          <button
            onClick={refreshData}
            className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center gap-2"
          >
            <RefreshCw size={20} />
            تحديث
          </button>
          <button
            onClick={() => setShowColumnSettings(true)}
            className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors flex items-center gap-2"
          >
            <Settings size={20} />
            إعدادات الأعمدة
          </button>
          <button
            onClick={() => setShowPrintModal(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
          >
            <Printer size={20} />
            طباعة
          </button>
          <button
            onClick={() => setShowPrintModal(true)}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
          >
            <Download size={20} />
            تصدير Word
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            إضافة بيع جديد
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-semibold text-gray-700">إجمالي المبيعات المدفوعة</h3>
            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
              مدفوع
            </span>
          </div>
          <p className="text-2xl font-bold text-green-600">
            {formatCurrency(summary.total_sales || 0)}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            من أصل {formatCurrency(summary.all_sales_total || 0)} إجمالي المبيعات
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-semibold text-gray-700">عدد المبيعات المدفوعة</h3>
            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
              مدفوع
            </span>
          </div>
          <p className="text-2xl font-bold text-blue-600">
            {summary.total_count || 0}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            من أصل {summary.all_sales_count || 0} إجمالي المبيعات
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-semibold text-gray-700">مبيعات اليوم المدفوعة</h3>
            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
              مدفوع
            </span>
          </div>
          <p className="text-2xl font-bold text-purple-600">
            {formatCurrency(summary.today_sales || 0)}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-semibold text-gray-700">مبيعات الشهر المدفوعة</h3>
            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
              مدفوع
            </span>
          </div>
          <p className="text-2xl font-bold text-orange-600">
            {formatCurrency(summary.monthly_sales || 0)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">اسم العميل</label>
            <input
              type="text"
              value={filters.customer}
              onChange={(e) => handleFilterChange('customer', e.target.value)}
              placeholder="البحث في اسم العميل..."
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">من تاريخ</label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">إلى تاريخ</label>
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">طريقة الدفع</label>
            <select
              value={filters.paymentMethod}
              onChange={(e) => handleFilterChange('paymentMethod', e.target.value)}
              className="input-field"
            >
              <option value="">الكل</option>
              <option value="نقداً">نقداً</option>
              <option value="بطاقة ائتمان">بطاقة ائتمان</option>
              <option value="تحويل بنكي">تحويل بنكي</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">حالة الدفع</label>
            <select
              value={filters.paymentStatus}
              onChange={(e) => handleFilterChange('paymentStatus', e.target.value)}
              className="input-field"
            >
              <option value="">الكل</option>
              <option value="paid">مدفوع</option>
              <option value="unpaid">غير مدفوع</option>
              <option value="partial">مدفوع جزئياً</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={clearFilters}
              className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              مسح الفلاتر
            </button>
          </div>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <SalesForm
          onSubmit={handleSubmit}
          initialData={editingSale}
          onCancel={() => {
            setShowForm(false);
            setEditingSale(null);
          }}
        />
      )}

      {/* Sales List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">قائمة المبيعات</h2>
        </div>
        
        {isLoading ? (
          <div className="p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">جاري التحميل...</p>
          </div>
        ) : sales.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            لا توجد مبيعات لعرضها
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {columnSettings.customer && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      العميل
                    </th>
                  )}
                  {columnSettings.productType && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      نوع المنتج
                    </th>
                  )}
                  {columnSettings.quantity && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      الكمية
                    </th>
                  )}
                  {columnSettings.totalAmount && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      المبلغ الإجمالي
                    </th>
                  )}
                  {columnSettings.paidAmount && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      المبلغ المدفوع
                    </th>
                  )}
                  {columnSettings.remainingAmount && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      المبلغ المتبقي
                    </th>
                  )}
                  {columnSettings.paymentStatus && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      حالة الدفع
                    </th>
                  )}
                  {columnSettings.paymentMethod && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      طريقة الدفع
                    </th>
                  )}
                  {columnSettings.date && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      التاريخ
                    </th>
                  )}
                  {columnSettings.actions && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      الإجراءات
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-gray-50">
                    {columnSettings.customer && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{sale.customer_name}</div>
                        <div className="text-sm text-gray-500">{sale.customer_phone}</div>
                      </td>
                    )}
                    {columnSettings.productType && (
                      <td className="px-6 py-4">
                        {sale.items?.map((item, index) => (
                          <div key={index} className="text-sm text-gray-700 border-b border-gray-100 pb-1 mb-1">
                            <div className="font-medium whitespace-nowrap">{item.product_name}</div>
                          </div>
                        ))}
                      </td>
                    )}

                    {columnSettings.quantity && (
                      <td className="px-6 py-4">
                        {sale.items?.map((item, index) => (
                          <div key={index} className="text-sm text-gray-700 border-b border-gray-100 pb-1 mb-1">
                            <div className="font-medium whitespace-nowrap">{item.quantity} {item.unit}</div>
                          </div>
                        ))}
                      </td>
                    )}
                    {columnSettings.totalAmount && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                        {formatCurrency(sale.total_amount)}
                      </td>
                    )}
                    {columnSettings.paidAmount && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                        {formatCurrency(sale.paid_amount)}
                      </td>
                    )}
                    {columnSettings.remainingAmount && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600">
                        {formatCurrency(sale.remaining_amount)}
                      </td>
                    )}
                    {columnSettings.paymentStatus && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        {sale.remaining_amount > 0 ? (
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                            غير مكتمل الدفع
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                            مكتمل الدفع
                          </span>
                        )}
                      </td>
                    )}
                    {columnSettings.paymentMethod && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {sale.payment_method}
                        </span>
                      </td>
                    )}
                    {columnSettings.date && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(sale.sale_date).toLocaleDateString('ar-EG')}
                      </td>
                    )}
                    {columnSettings.actions && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2 space-x-reverse">
                          <button
                            onClick={() => handleEdit(sale)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            تعديل
                          </button>
                          <button
                            onClick={() => handleDelete(sale.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            حذف
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Column Settings Modal */}
      {showColumnSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-h-96 overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-800">إعدادات الأعمدة</h3>
              <button
                onClick={() => setShowColumnSettings(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">العميل</label>
                <input
                  type="checkbox"
                  checked={columnSettings.customer}
                  onChange={() => toggleColumn('customer')}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">نوع المنتج</label>
                <input
                  type="checkbox"
                  checked={columnSettings.productType}
                  onChange={() => toggleColumn('productType')}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">الكمية</label>
                <input
                  type="checkbox"
                  checked={columnSettings.quantity}
                  onChange={() => toggleColumn('quantity')}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">المبلغ الإجمالي</label>
                <input
                  type="checkbox"
                  checked={columnSettings.totalAmount}
                  onChange={() => toggleColumn('totalAmount')}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">المبلغ المدفوع</label>
                <input
                  type="checkbox"
                  checked={columnSettings.paidAmount}
                  onChange={() => toggleColumn('paidAmount')}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">المبلغ المتبقي</label>
                <input
                  type="checkbox"
                  checked={columnSettings.remainingAmount}
                  onChange={() => toggleColumn('remainingAmount')}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">حالة الدفع</label>
                <input
                  type="checkbox"
                  checked={columnSettings.paymentStatus}
                  onChange={() => toggleColumn('paymentStatus')}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">طريقة الدفع</label>
                <input
                  type="checkbox"
                  checked={columnSettings.paymentMethod}
                  onChange={() => toggleColumn('paymentMethod')}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">التاريخ</label>
                <input
                  type="checkbox"
                  checked={columnSettings.date}
                  onChange={() => toggleColumn('date')}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">الإجراءات</label>
                <input
                  type="checkbox"
                  checked={columnSettings.actions}
                  onChange={() => toggleColumn('actions')}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
            </div>
            
            <div className="flex gap-2 mt-6">
              <button
                onClick={resetColumnSettings}
                className="flex-1 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
              >
                إعادة تعيين
              </button>
              <button
                onClick={() => setShowColumnSettings(false)}
                className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                حفظ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Modal */}
      <SalesPrintModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        sales={sales}
        onPrint={handlePrint}
      />
    </div>
  );
};

export default Sales;
          