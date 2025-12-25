import React, { useState } from 'react';
import { Printer, Download, X } from 'lucide-react';

const ShipmentsPrintModal = ({ isOpen, onClose, shipments, onPrint, onExportToWord }) => {
  const [selectedColumns, setSelectedColumns] = useState({
    supplier_name: true,
    supplier_phone: true,
    vehicle_id: true,
    number_of_chickens: true,
    total_amount: true,
    driver_name: true,
    total_weight: true,
    damage_losses: true,
    price_per_kg: true,
    transportation_price: true,
    net_weight: true,
    average_weight: true,
    paid_amount: true,
    payment_status: true,
    shipment_date: true,
    expected_delivery_date: true,
    actual_delivery_date: true,
    date: true,
    remarks: true,
    invoice_number: true,
    created_date: true
  });

  const [selectedTemplate, setSelectedTemplate] = useState('default');
  const [includeHeader, setIncludeHeader] = useState(true);
  const [includeFooter, setIncludeFooter] = useState(true);
  const [selectedWordFile, setSelectedWordFile] = useState(null);
  const [useCustomTemplate, setUseCustomTemplate] = useState(false);

  const columnOptions = [
    { key: 'supplier_name', label: 'اسم المورد', arabic: 'اسم المورد' },
    { key: 'supplier_phone', label: 'رقم هاتف المورد', arabic: 'رقم هاتف المورد' },
    { key: 'vehicle_id', label: 'عنوان المورد', arabic: 'عنوان المورد' },
    { key: 'number_of_chickens', label: 'الكمية', arabic: 'الكمية' },
    { key: 'total_amount', label: 'إجمالي المبلغ', arabic: 'إجمالي المبلغ' },
    { key: 'driver_name', label: 'اسم السائق', arabic: 'اسم السائق' },
    { key: 'total_weight', label: 'الوزن الإجمالي', arabic: 'الوزن الإجمالي' },
    { key: 'damage_losses', label: 'الخسائر والأضرار', arabic: 'الخسائر والأضرار' },
    { key: 'price_per_kg', label: 'السعر لكل كجم', arabic: 'السعر لكل كجم' },
    { key: 'transportation_price', label: 'سعر النقل', arabic: 'سعر النقل' },
    { key: 'net_weight', label: 'الوزن الصافي', arabic: 'الوزن الصافي' },
    { key: 'average_weight', label: 'متوسط الوزن', arabic: 'متوسط الوزن' },
    { key: 'paid_amount', label: 'المبلغ المدفوع', arabic: 'المبلغ المدفوع' },
    { key: 'payment_status', label: 'حالة الدفع', arabic: 'حالة الدفع' },
    { key: 'shipment_date', label: 'تاريخ الشحنة', arabic: 'تاريخ الشحنة' },
    { key: 'expected_delivery_date', label: 'تاريخ التسليم المتوقع', arabic: 'تاريخ التسليم المتوقع' },
    { key: 'actual_delivery_date', label: 'تاريخ التسليم الفعلي', arabic: 'تاريخ التسليم الفعلي' },
    { key: 'date', label: 'التاريخ', arabic: 'التاريخ' },
    { key: 'remarks', label: 'ملاحظات', arabic: 'ملاحظات' },
    { key: 'invoice_number', label: 'رقم الفاتورة', arabic: 'رقم الفاتورة' },
    { key: 'created_date', label: 'تاريخ الإنشاء', arabic: 'تاريخ الإنشاء' }
  ];

  const templateOptions = [
    { value: 'default', label: 'قالب افتراضي', arabic: 'قالب افتراضي' },
    { value: 'detailed', label: 'قالب مفصل', arabic: 'قالب مفصل' },
    { value: 'summary', label: 'قالب ملخص', arabic: 'قالب ملخص' }
  ];

  const handleColumnToggle = (columnKey) => {
    setSelectedColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey]
    }));
  };

  const handleSelectAllColumns = () => {
    const allSelected = {};
    columnOptions.forEach(option => {
      allSelected[option.key] = true;
    });
    setSelectedColumns(allSelected);
  };

  const handleDeselectAllColumns = () => {
    const noneSelected = {};
    columnOptions.forEach(option => {
      noneSelected[option.key] = false;
    });
    setSelectedColumns(noneSelected);
  };

  const handlePrint = () => {
    const printData = {
      shipments: shipments,
      columns: selectedColumns,
      template: selectedTemplate,
      includeHeader,
      includeFooter,
      customWordFile: useCustomTemplate ? selectedWordFile : null
    };
    onPrint(printData);
    onClose();
  };

  const handleExportToWord = () => {
    // Validate that there are shipments to export
    if (!shipments || shipments.length === 0) {
      alert('لا توجد بيانات شحنات للتصدير');
      return;
    }
    
    // Validate that a Word file is selected when using custom template
    if (useCustomTemplate && !selectedWordFile) {
      alert('يرجى اختيار ملف Word عند استخدام القالب المخصص');
      return;
    }
    
    const printData = {
      shipments: shipments,
      columns: selectedColumns,
      template: selectedTemplate,
      includeHeader,
      includeFooter,
      customWordFile: useCustomTemplate ? selectedWordFile : null
    };
    onExportToWord(printData);
    onClose();
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file && file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      setSelectedWordFile(file);
    } else {
      alert('يرجى اختيار ملف Word صحيح (.docx)');
      event.target.value = '';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-800">إعدادات الطباعة والتصدير</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X size={24} />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Column Selection */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium text-gray-700">اختيار الأعمدة</h3>
              <div className="flex gap-2">
                <button
                  onClick={handleSelectAllColumns}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  تحديد الكل
                </button>
                <button
                  onClick={handleDeselectAllColumns}
                  className="text-sm text-red-600 hover:text-red-800"
                >
                  إلغاء التحديد
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto">
              {columnOptions.map(option => (
                <label key={option.key} className="flex items-center space-x-3 space-x-reverse">
                  <input
                    type="checkbox"
                    checked={selectedColumns[option.key] || false}
                    onChange={() => handleColumnToggle(option.key)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">{option.arabic}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Template and Options */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-medium text-gray-700 mb-2">قالب الطباعة</h3>
              <select
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {templateOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.arabic}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="flex items-center space-x-3 space-x-reverse">
                <input
                  type="checkbox"
                  checked={includeHeader}
                  onChange={(e) => setIncludeHeader(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">تضمين الترويسة</span>
              </label>
              
              <label className="flex items-center space-x-3 space-x-reverse">
                <input
                  type="checkbox"
                  checked={includeFooter}
                  onChange={(e) => setIncludeFooter(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">تضمين التذييل</span>
              </label>
            </div>

            {/* Custom Word Template */}
            <div className="space-y-2">
              <label className="flex items-center space-x-3 space-x-reverse">
                <input
                  type="checkbox"
                  checked={useCustomTemplate}
                  onChange={(e) => setUseCustomTemplate(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">استخدام قالب Word مخصص</span>
              </label>
              
              {useCustomTemplate && (
                <div>
                  <input
                    type="file"
                    accept=".docx"
                    onChange={handleFileChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    اختر ملف Word (.docx) لاستخدامه كقالب
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            إلغاء
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Printer size={16} />
            طباعة
          </button>
          <button
            onClick={handleExportToWord}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            <Download size={16} />
            تصدير Word
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShipmentsPrintModal;
