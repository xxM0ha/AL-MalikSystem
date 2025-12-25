import React, { useState } from 'react';
import { Printer, Download, X, Move, ArrowUp, ArrowDown } from 'lucide-react';

const SalesPrintModal = ({ isOpen, onClose, sales, onPrint }) => {
  // Load settings from localStorage
  const loadSettings = () => {
    const saved = localStorage.getItem('sales-print-settings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing saved print settings:', e);
      }
    }
    return {
      selectedColumns: {
        invoice_number: true,
        customer_name: true,
        customer_phone: true,
        sale_date: true,
        total_amount: true,
        paid_amount: true,
        remaining_amount: true,
        status: true,
        payment_method: true,
        productType: true,
        quantity: true
      },
      selectedTemplate: 'default',
      includeHeader: true,
      includeFooter: true,
      columnOrder: [
        'invoice_number',
        'customer_name',
        'customer_phone',
        'sale_date',
        'total_amount',
        'paid_amount',
        'remaining_amount',
        'status',
        'payment_method',
        'productType',
        'quantity'
      ]
    };
  };

  const savedSettings = loadSettings();
  const [selectedColumns, setSelectedColumns] = useState(savedSettings.selectedColumns);
  const [selectedTemplate, setSelectedTemplate] = useState(savedSettings.selectedTemplate);
  const [includeHeader, setIncludeHeader] = useState(savedSettings.includeHeader);
  const [includeFooter, setIncludeFooter] = useState(savedSettings.includeFooter);
  const [selectedWordFile, setSelectedWordFile] = useState(null);
  const [useCustomTemplate, setUseCustomTemplate] = useState(false);
  const [columnOrder, setColumnOrder] = useState(savedSettings.columnOrder);

  const columnOptions = [
    { key: 'invoice_number', label: 'رقم الفاتورة', arabic: 'رقم الفاتورة' },
    { key: 'customer_name', label: 'اسم العميل', arabic: 'اسم العميل' },
    { key: 'customer_phone', label: 'رقم الهاتف', arabic: 'رقم الهاتف' },
    { key: 'sale_date', label: 'تاريخ البيع', arabic: 'تاريخ البيع' },
    { key: 'total_amount', label: 'إجمالي المبلغ', arabic: 'إجمالي المبلغ' },
    { key: 'paid_amount', label: 'المبلغ المدفوع', arabic: 'المبلغ المدفوع' },
    { key: 'remaining_amount', label: 'المبلغ المتبقي', arabic: 'المبلغ المتبقي' },
    { key: 'status', label: 'الحالة', arabic: 'الحالة' },
    { key: 'payment_method', label: 'طريقة الدفع', arabic: 'طريقة الدفع' },
    { key: 'productType', label: 'نوع المنتج', arabic: 'نوع المنتج' },
    { key: 'quantity', label: 'الكمية', arabic: 'الكمية' }
  ];

  const templateOptions = [
    { value: 'default', label: 'قالب افتراضي', arabic: 'قالب افتراضي' },
    { value: 'detailed', label: 'قالب مفصل', arabic: 'قالب مفصل' },
    { value: 'summary', label: 'قالب ملخص', arabic: 'قالب ملخص' },
    { value: 'invoice', label: 'قالب فاتورة', arabic: 'قالب فاتورة' }
  ];

  const saveSettings = (newSettings) => {
    localStorage.setItem('sales-print-settings', JSON.stringify(newSettings));
  };

  const handleColumnToggle = (columnKey) => {
    setSelectedColumns(prev => {
      const newColumns = {
        ...prev,
        [columnKey]: !prev[columnKey]
      };
      saveSettings({
        selectedColumns: newColumns,
        selectedTemplate,
        includeHeader,
        includeFooter,
        columnOrder
      });
      return newColumns;
    });
  };

  const handleSelectAllColumns = () => {
    const allSelected = {};
    columnOptions.forEach(option => {
      allSelected[option.key] = true;
    });
    setSelectedColumns(allSelected);
    saveSettings({
      selectedColumns: allSelected,
      selectedTemplate,
      includeHeader,
      includeFooter,
      columnOrder
    });
  };

  const handleDeselectAllColumns = () => {
    const noneSelected = {};
    columnOptions.forEach(option => {
      noneSelected[option.key] = false;
    });
    setSelectedColumns(noneSelected);
    saveSettings({
      selectedColumns: noneSelected,
      selectedTemplate,
      includeHeader,
      includeFooter,
      columnOrder
    });
  };

  const moveColumnUp = (index) => {
    if (index > 0) {
      const newOrder = [...columnOrder];
      [newOrder[index], newOrder[index - 1]] = [newOrder[index - 1], newOrder[index]];
      setColumnOrder(newOrder);
      saveSettings({
        selectedColumns,
        selectedTemplate,
        includeHeader,
        includeFooter,
        columnOrder: newOrder
      });
    }
  };

  const moveColumnDown = (index) => {
    if (index < columnOrder.length - 1) {
      const newOrder = [...columnOrder];
      [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
      setColumnOrder(newOrder);
      saveSettings({
        selectedColumns,
        selectedTemplate,
        includeHeader,
        includeFooter,
        columnOrder: newOrder
      });
    }
  };

  const resetColumnOrder = () => {
    const defaultOrder = [
      'invoice_number',
      'customer_name',
      'customer_phone',
      'sale_date',
      'total_amount',
      'paid_amount',
      'remaining_amount',
      'status',
      'payment_method',
      'productType',
      'quantity'
    ];
    setColumnOrder(defaultOrder);
    saveSettings({
      selectedColumns,
      selectedTemplate,
      includeHeader,
      includeFooter,
      columnOrder: defaultOrder
    });
  };

  const handlePrint = () => {
    const printData = {
      sales: sales,
      columns: selectedColumns,
      columnOrder: columnOrder,
      template: selectedTemplate,
      includeHeader,
      includeFooter,
      customWordFile: useCustomTemplate ? selectedWordFile : null
    };
    onPrint(printData);
    onClose();
  };

  const handleExportToWord = () => {
    // Validate that there are sales to export
    if (!sales || sales.length === 0) {
      alert('لا توجد بيانات مبيعات للتصدير');
      return;
    }
    
    // Validate that a Word file is selected when using custom template
    if (useCustomTemplate && !selectedWordFile) {
      alert('يرجى اختيار ملف Word عند استخدام القالب المخصص');
      return;
    }
    
    const printData = {
      sales: sales,
      columns: selectedColumns,
      columnOrder: columnOrder,
      template: selectedTemplate,
      includeHeader,
      includeFooter,
      customWordFile: useCustomTemplate ? selectedWordFile : null
    };
    
    // Show loading message
    const loadingMessage = document.createElement('div');
    loadingMessage.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      padding: 20px;
      border: 1px solid #ccc;
      border-radius: 8px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      z-index: 10000;
      text-align: center;
    `;
    loadingMessage.innerHTML = `
      <div>جاري تصدير الملف إلى Word...</div>
      <div style="margin-top: 10px; font-size: 12px; color: #666;">يرجى الانتظار</div>
    `;
    document.body.appendChild(loadingMessage);
    
    // Call the export function directly
    if (useCustomTemplate && selectedWordFile) {
      // Use Word template service directly for custom files
      import('../services/wordTemplateService').then(({ default: wordTemplateService }) => {
        wordTemplateService.processTemplateWithFile(selectedWordFile, printData)
          .then(() => {
            document.body.removeChild(loadingMessage);
            alert('تم تصدير الملف إلى Word بنجاح');
            onClose();
          })
          .catch((error) => {
            document.body.removeChild(loadingMessage);
            console.error('Export error:', error);
            alert(`حدث خطأ أثناء تصدير الملف إلى Word: ${error.message}`);
          });
      }).catch((importError) => {
        document.body.removeChild(loadingMessage);
        console.error('Import error:', importError);
        alert('حدث خطأ في تحميل خدمة Word');
      });
    } else {
      // Use regular export
      import('../services/printService').then(({ default: printService }) => {
        printService.exportToWord(printData)
          .then(() => {
            document.body.removeChild(loadingMessage);
            alert('تم تصدير الملف إلى Word بنجاح');
            onClose();
          })
          .catch((error) => {
            document.body.removeChild(loadingMessage);
            console.error('Export error:', error);
            alert(`حدث خطأ أثناء تصدير الملف إلى Word: ${error.message}`);
          });
      }).catch((importError) => {
        document.body.removeChild(loadingMessage);
        console.error('Import error:', importError);
        alert('حدث خطأ في تحميل خدمة الطباعة');
      });
    }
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('ar-EG');
  };

  const formatCurrency = (amount) => {
    return `${parseFloat(amount).toLocaleString()} د.ع`;
  };

  const getStatusText = (status) => {
    const statusMap = {
      'completed': 'مكتمل',
      'pending': 'معلق',
      'cancelled': 'ملغي',
      'refunded': 'مسترد'
    };
    return statusMap[status] || status;
  };

  const getPaymentMethodText = (method) => {
    const methodMap = {
      'cash': 'نقداً',
      'card': 'بطاقة ائتمان',
      'transfer': 'تحويل بنكي',
      'check': 'شيك'
    };
    return methodMap[method] || method;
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
              <h3 className="text-lg font-medium text-gray-700">اختيار الأعمدة وترتيبها</h3>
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
                      إلغاء الكل
                    </button>
                    <button
                      onClick={resetColumnOrder}
                      className="text-sm text-gray-600 hover:text-gray-800"
                    >
                      إعادة ترتيب
                    </button>
                  </div>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {columnOrder.map((columnKey, index) => {
                    const option = columnOptions.find(opt => opt.key === columnKey);
                    if (!option) return null;
                    
                    return (
                      <div key={columnKey} className="flex items-center justify-between p-2 bg-gray-50 rounded border">
                        <div className="flex items-center space-x-3 space-x-reverse">
                          <input
                            type="checkbox"
                            checked={selectedColumns[columnKey] || false}
                            onChange={() => handleColumnToggle(columnKey)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700">{option.arabic}</span>
                        </div>
                        <div className="flex items-center space-x-1 space-x-reverse">
                          <button
                            onClick={() => moveColumnUp(index)}
                            disabled={index === 0}
                            className="p-1 text-gray-500 hover:text-gray-700 disabled:text-gray-300"
                            title="تحريك لأعلى"
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            onClick={() => moveColumnDown(index)}
                            disabled={index === columnOrder.length - 1}
                            className="p-1 text-gray-500 hover:text-gray-700 disabled:text-gray-300"
                            title="تحريك لأسفل"
                          >
                            <ArrowDown size={14} />
                          </button>
                          <Move size={14} className="text-gray-400" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

          {/* Template and Options */}
          <div className="space-y-4">
               <div>
              <h3 className="text-lg font-medium text-gray-700 mb-2">قالب الطباعة</h3>
              <select
                value={selectedTemplate}
                onChange={(e) => {
                  const newTemplate = e.target.value;
                  setSelectedTemplate(newTemplate);
                  saveSettings({
                    selectedColumns,
                    selectedTemplate: newTemplate,
                    includeHeader,
                    includeFooter,
                    columnOrder
                  });
                }}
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
                  onChange={(e) => {
                    const newIncludeHeader = e.target.checked;
                    setIncludeHeader(newIncludeHeader);
                    saveSettings({
                      selectedColumns,
                      selectedTemplate,
                      includeHeader: newIncludeHeader,
                      includeFooter,
                      columnOrder
                    });
                  }}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                       <span className="text-sm text-gray-700">تضمين الترويسة</span>
                     </label>
              
                     <label className="flex items-center space-x-3 space-x-reverse">
                                       <input
                  type="checkbox"
                  checked={includeFooter}
                  onChange={(e) => {
                    const newIncludeFooter = e.target.checked;
                    setIncludeFooter(newIncludeFooter);
                    saveSettings({
                      selectedColumns,
                      selectedTemplate,
                      includeHeader,
                      includeFooter: newIncludeFooter,
                      columnOrder
                    });
                  }}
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

export default SalesPrintModal;
