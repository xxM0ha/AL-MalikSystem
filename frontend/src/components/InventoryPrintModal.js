import React, { useState } from 'react';
import { Printer, Download, X, Move, ArrowUp, ArrowDown } from 'lucide-react';

const InventoryPrintModal = ({ isOpen, onClose, inventory, onPrint }) => {
  // Load settings from localStorage
  const loadSettings = () => {
    const saved = localStorage.getItem('inventory-print-settings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing saved print settings:', e);
      }
    }
    return {
      selectedColumns: {
        item_name: true,
        item_type: true,
        chicken_type: true,
        custom_item_name: true,
        quantity: true,
        total_pieces: true,
        total_weight: true,
        unit_price: true,
        owner_type: true,
        delivery_date: true
      },
      selectedTemplate: 'default',
      includeHeader: true,
      includeFooter: true,
      columnOrder: [
        'item_name',
        'item_type',
        'chicken_type',
        'custom_item_name',
        'quantity',
        'total_pieces',
        'total_weight',
        'unit_price',
        'owner_type',
        'delivery_date'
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
    { key: 'item_name', label: 'اسم الصنف', arabic: 'اسم الصنف' },
    { key: 'item_type', label: 'النوع', arabic: 'النوع' },
    { key: 'chicken_type', label: 'نوع الدجاج', arabic: 'نوع الدجاج' },
    { key: 'custom_item_name', label: 'اسم المنتج المخصص', arabic: 'اسم المنتج المخصص' },
    { key: 'quantity', label: 'الكمية', arabic: 'الكمية' },
    { key: 'total_pieces', label: 'إجمالي القطع', arabic: 'إجمالي القطع' },
    { key: 'total_weight', label: 'إجمالي الوزن', arabic: 'إجمالي الوزن' },
    { key: 'unit_price', label: 'سعر الوحدة', arabic: 'سعر الوحدة' },
    { key: 'owner_type', label: 'نوع المالك', arabic: 'نوع المالك' },
    { key: 'delivery_date', label: 'تاريخ التسليم', arabic: 'تاريخ التسليم' }
  ];

  const templateOptions = [
    { value: 'default', label: 'قالب افتراضي', arabic: 'قالب افتراضي' },
    { value: 'detailed', label: 'قالب مفصل', arabic: 'قالب مفصل' },
    { value: 'summary', label: 'قالب ملخص', arabic: 'قالب ملخص' },
    { value: 'inventory', label: 'قالب مخزون', arabic: 'قالب مخزون' }
  ];

  const saveSettings = (newSettings) => {
    localStorage.setItem('inventory-print-settings', JSON.stringify(newSettings));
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
      'item_name',
      'item_type',
      'chicken_type',
      'custom_item_name',
      'quantity',
      'total_pieces',
      'total_weight',
      'unit_price',
      'owner_type',
      'delivery_date'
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
      data: inventory,
      selectedColumns,
      selectedTemplate,
      includeHeader,
      includeFooter,
      columnOrder
    };
    onPrint(printData);
  };

  const handleExportToWord = () => {
    const printData = {
      data: inventory,
      selectedColumns,
      selectedTemplate,
      includeHeader,
      includeFooter,
      columnOrder,
      exportType: 'word'
    };
    onPrint(printData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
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
                  className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                >
                  تحديد الكل
                </button>
                <button
                  onClick={handleDeselectAllColumns}
                  className="text-sm bg-gray-600 text-white px-3 py-1 rounded hover:bg-gray-700"
                >
                  إلغاء التحديد
                </button>
              </div>
            </div>

            <div className="space-y-3 max-h-60 overflow-y-auto">
              {columnOrder.map((columnKey, index) => {
                const column = columnOptions.find(opt => opt.key === columnKey);
                if (!column) return null;

                return (
                  <div key={columnKey} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedColumns[columnKey]}
                        onChange={() => handleColumnToggle(columnKey)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium text-gray-700">{column.arabic}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => moveColumnUp(index)}
                        disabled={index === 0}
                        className="p-1 text-gray-500 hover:text-gray-700 disabled:opacity-50"
                      >
                        <ArrowUp size={16} />
                      </button>
                      <button
                        onClick={() => moveColumnDown(index)}
                        disabled={index === columnOrder.length - 1}
                        className="p-1 text-gray-500 hover:text-gray-700 disabled:opacity-50"
                      >
                        <ArrowDown size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={resetColumnOrder}
              className="w-full bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              إعادة ترتيب الأعمدة
            </button>
          </div>

          {/* Template and Options */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-medium text-gray-700 mb-3">خيارات القالب</h3>
              <select
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {templateOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.arabic}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">تضمين الترويسة</label>
                <input
                  type="checkbox"
                  checked={includeHeader}
                  onChange={(e) => setIncludeHeader(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">تضمين التذييل</label>
                <input
                  type="checkbox"
                  checked={includeFooter}
                  onChange={(e) => setIncludeFooter(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="pt-4">
              <div className="text-sm text-gray-600 mb-4">
                <p>عدد العناصر المحددة: <span className="font-semibold">{inventory.length}</span></p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mt-6 pt-6 border-t border-gray-200">
          <button
            onClick={handlePrint}
            className="flex-1 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
          >
            <Printer size={20} />
            طباعة
          </button>
          <button
            onClick={handleExportToWord}
            className="flex-1 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center gap-2"
          >
            <Download size={20} />
            تصدير Word
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-gray-500 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};

export default InventoryPrintModal;
