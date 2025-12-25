import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { Plus, Settings, X, Printer, Download } from 'lucide-react';
import { shipmentsAPI } from '../services/api';
import { formatCurrency } from '../utils/formatters';
import ShipmentsForm from '../components/ShipmentsForm';
import ShipmentsPrintModal from '../components/ShipmentsPrintModal';
import printService from '../services/printService';
import { toast } from 'react-hot-toast';

const Shipments = () => {
  const [showForm, setShowForm] = useState(false);
  const [editingShipment, setEditingShipment] = useState(null);
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const queryClient = useQueryClient();

  // Available columns configuration
  const availableColumns = {
    supplier_name: { label: 'اسم المورد', key: 'supplier_name' },
    supplier_phone: { label: 'رقم هاتف المورد', key: 'supplier_phone' },
    vehicle_id: { label: 'عنوان المورد', key: 'vehicle_id' },
    number_of_chickens: { label: 'الكمية', key: 'number_of_chickens' },
    total_amount: { label: 'إجمالي المبلغ', key: 'total_amount' },
    driver_name: { label: 'اسم السائق', key: 'driver_name' },
    total_weight: { label: 'الوزن الإجمالي', key: 'total_weight' },
    damage_losses: { label: 'الخسائر والأضرار', key: 'damage_losses' },
    price_per_kg: { label: 'السعر لكل كجم', key: 'price_per_kg' },
    transportation_price: { label: 'سعر النقل', key: 'transportation_price' },
    net_weight: { label: 'الوزن الصافي', key: 'net_weight' },
    average_weight: { label: 'متوسط الوزن', key: 'average_weight' },
    paid_amount: { label: 'المبلغ المدفوع', key: 'paid_amount' },
    payment_status: { label: 'حالة الدفع', key: 'payment_status' },
    shipment_date: { label: 'تاريخ الشحنة', key: 'shipment_date' },
    expected_delivery_date: { label: 'التاريخ', key: 'expected_delivery_date' },
    actual_delivery_date: { label: 'تاريخ التسليم الفعلي', key: 'actual_delivery_date' },
    date: { label: 'التاريخ', key: 'date' },
    remarks: { label: 'ملاحظات', key: 'remarks' },
    invoice_number: { label: 'رقم الفاتورة', key: 'invoice_number' },
    created_date: { label: 'تاريخ الإنشاء', key: 'created_date' }
  };

  // Load saved column preferences from localStorage
  const [selectedColumns, setSelectedColumns] = useState(() => {
    const saved = localStorage.getItem('shipmentsTableColumns');
    if (saved) {
      return JSON.parse(saved);
    }
    // Default columns
    return {
      supplier_name: true,
      vehicle_id: true,
      number_of_chickens: true,
      unit_price: true,
      total_amount: true,
      expected_delivery_date: true
    };
  });

  // Save column preferences to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('shipmentsTableColumns', JSON.stringify(selectedColumns));
  }, [selectedColumns]);

  // Get active columns (only selected ones)
  const activeColumns = Object.keys(availableColumns).filter(key => selectedColumns[key]);

  // Basic filters (date range and search can be added similarly)
  const [filters, setFilters] = useState({
    from_date: '',
    to_date: '',
    search: ''
  });

  const { data: shipmentsResponse, isLoading } = useQuery(
    ['shipments', filters],
    () => shipmentsAPI.getShipments({
      from_date: filters.from_date || undefined,
      to_date: filters.to_date || undefined,
      search: filters.search || undefined,
    }),
    {
      refetchOnWindowFocus: false,
      refetchInterval: false,
      staleTime: 5 * 60 * 1000,
      cacheTime: 10 * 60 * 1000,
      onSuccess: (data) => {
        console.log('✅ Shipments API response:', data);
        console.log('📦 Shipments data:', data?.data);
      },
      onError: (error) => {
        console.error('❌ Shipments API error:', error);
      }
    }
  );

  // Extract shipments data from response
  const shipments = shipmentsResponse?.data?.results || shipmentsResponse?.data || [];
  
  console.log('🔍 Processed shipments:', shipments);
  console.log('📊 Shipments array check:', Array.isArray(shipments));
  
  // Debug vehicle_id data (supplier address)
  if (shipments.length > 0) {
    console.log('🏠 First shipment vehicle_id (supplier address):', shipments[0].vehicle_id);
    console.log('🏠 All shipments vehicle_id:', shipments.map(s => s.vehicle_id));
  }

  const { data: summaryResponse, isLoading: summaryLoading, error: summaryError } = useQuery(
    ['shipments-summary', filters],
    () => shipmentsAPI.summary({
      from_date: filters.from_date || undefined,
      to_date: filters.to_date || undefined,
    }),
    {
      refetchOnWindowFocus: false,
      refetchInterval: false,
      staleTime: 5 * 60 * 1000,
      cacheTime: 10 * 60 * 1000,
      onSuccess: (data) => {
        console.log('✅ Shipments Summary API response:', data);
        console.log('📊 Summary data:', data?.data);
      },
      onError: (error) => {
        console.error('❌ Shipments Summary API error:', error);
      }
    }
  );

  // Extract summary data from response
  const summary = summaryResponse?.data || {};
  
  console.log('🔍 Summary data being used:', summary);
  console.log('🔍 Summary loading:', summaryLoading);
  console.log('🔍 Summary error:', summaryError);

  const deleteMutation = useMutation(
    shipmentsAPI.deleteShipment,
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['shipments']);
        queryClient.invalidateQueries(['shipments-summary']);
      },
    }
  );

  const createMutation = useMutation(
    shipmentsAPI.createShipment,
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['shipments']);
        queryClient.invalidateQueries(['shipments-summary']);
      },
    }
  );

  const updateMutation = useMutation(
    ({ id, data }) => shipmentsAPI.updateShipment(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['shipments']);
        queryClient.invalidateQueries(['shipments-summary']);
      },
    }
  );

  const handleDelete = (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الشحنة؟')) {
      deleteMutation.mutate(id);
    }
  };

  const handleEdit = (shipment) => {
    setEditingShipment(shipment);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingShipment(null);
  };

  const handleSubmit = (formData) => {
    if (editingShipment) {
      // Update existing shipment
      updateMutation.mutate({ id: editingShipment.id, data: formData });
    } else {
      // Create new shipment
      createMutation.mutate(formData);
    }
    handleFormClose();
  };

  const handleColumnToggle = (columnKey) => {
    setSelectedColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey]
    }));
  };

  const resetToDefault = () => {
    const defaultColumns = {
      supplier_name: true,
      vehicle_id: true,
      number_of_chickens: true,
      unit_price: true,
      total_amount: true,
      expected_delivery_date: true
    };
    setSelectedColumns(defaultColumns);
  };

  // Force include vehicle_id if it's missing
  useEffect(() => {
    if (!selectedColumns.vehicle_id) {
      setSelectedColumns(prev => ({
        ...prev,
        vehicle_id: true
      }));
    }
  }, [selectedColumns.vehicle_id]);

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

  const renderCellValue = (shipment, columnKey) => {
    const value = shipment[columnKey];
    
    switch (columnKey) {
      case 'unit_price':
      case 'transportation_price':
      case 'price_per_kg':
      case 'paid_amount':
        return formatCurrency(value);
      
      case 'total_amount':
        return value ? `${parseInt(value).toLocaleString('en-US')}` : '-';
      
      case 'total_weight':
      case 'net_weight':
      case 'average_weight':
      case 'damage_losses':
        return value ? `${value} كجم` : '-';
      
      case 'number_of_chickens':
        return value?.toLocaleString('en-US') || '0';
      
      case 'payment_status':
        return (
          <span className={`px-2 py-1 rounded-full text-xs ${
            value === 'مدفوع' ? 'bg-green-100 text-green-800' :
            value === 'مدفوع جزئياً' ? 'bg-yellow-100 text-yellow-800' :
            'bg-red-100 text-red-800'
          }`}>
            {value}
          </span>
        );
      
      case 'shipment_date':
      case 'expected_delivery_date':
      case 'actual_delivery_date':
      case 'date':
      case 'created_date':
        return value ? new Date(value).toLocaleDateString('en-US') : '-';
      
      default:
        return value || '-';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">إدارة الشحنات</h1>
        <div className="flex gap-2">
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
            onClick={() => setShowColumnSelector(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            <Settings size={16} />
            إعدادات الأعمدة
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus size={16} />
            إضافة شحنة جديدة
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">إجمالي الشحنات</h3>
          <p className="text-2xl font-bold text-gray-900">{summary?.total_shipments || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">إجمالي الكمية</h3>
          <p className="text-2xl font-bold text-gray-900">{summary?.total_quantity?.toLocaleString() || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">إجمالي المبلغ المدفوع</h3>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(summary?.total_paid_amount || 0)}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">إجمالي المبلغ غير المدفوع</h3>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(summary?.total_unpaid_amount || 0)}</p>
        </div>
      </div>

      {/* Shipments Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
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
              {shipments && Array.isArray(shipments) ? shipments.map((shipment) => (
                <tr key={shipment.id} className="hover:bg-gray-50">
                  {activeColumns.map(columnKey => (
                    <td key={columnKey} className="px-4 py-3 text-sm text-gray-900">
                      {renderCellValue(shipment, columnKey)}
                    </td>
                  ))}
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(shipment)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        تعديل
                      </button>
                      <button
                        onClick={() => handleDelete(shipment.id)}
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
                    لا توجد شحنات لعرضها
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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

      {/* Shipments Form Modal */}
      {showForm && (
        <ShipmentsForm
          initialData={editingShipment}
          onSubmit={handleSubmit}
          onCancel={handleFormClose}
        />
      )}

      {/* Print Modal */}
      <ShipmentsPrintModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        shipments={shipments}
        onPrint={handlePrint}
        onExportToWord={handleExportToWord}
      />
    </div>
  );
};

export default Shipments;
