import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';
import { Plus, Settings, Printer, Download, Calendar } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { inventoryAPI } from '../services/api';
import InventoryForm from '../components/InventoryForm';
import InventoryPrintModal from '../components/InventoryPrintModal';
import printService from '../services/printService';
import { formatCurrency } from '../utils/formatters';

const Inventory = () => {
  const { isAuthenticated } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [deleteSingleFromGroup, setDeleteSingleFromGroup] = useState(null); // grouped item for single delete modal
  const [filters, setFilters] = useState({
    ownerType: 'all',
    chickenType: '',
    customItemName: '',
    dateFrom: '',
    dateTo: '',
    searchText: ''
  });

  // Load column settings from localStorage
  const loadColumnSettings = () => {
    const saved = localStorage.getItem('inventory-column-settings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing saved column settings:', e);
      }
    }
    return {
      itemName: true,
      itemType: true,
      chickenType: true,
      customItemName: true,
      quantity: true,
      totalPieces: true,
      totalWeight: true,
      ownerType: true,
      deliveryDate: true,
      actions: true
    };
  };

  // Column settings state
  const [showColumnSettings, setShowColumnSettings] = useState(false);
  const [columnSettings, setColumnSettings] = useState(loadColumnSettings);
  
  // Load date sorting preference from localStorage
  const loadDateSortingPreference = () => {
    const saved = localStorage.getItem('inventory-date-sorting');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing saved date sorting preference:', e);
      }
    }
    return false;
  };
  
  const [sortByDate, setSortByDate] = useState(loadDateSortingPreference);

  const queryClient = useQueryClient();

  const { data: inventoryData, isLoading, error } = useQuery(
    ['inventory', filters], 
    () => {
      const params = {
        owner_type: filters.ownerType !== 'all' ? filters.ownerType : undefined,
        chicken_type: filters.chickenType || undefined,
        custom_item_name: filters.customItemName || undefined,
        from_date: filters.dateFrom || undefined,
        to_date: filters.dateTo || undefined,
        search: filters.searchText || undefined,
      };
      console.log('🔍 Inventory API params:', params);
      return inventoryAPI.getItems(params).then(res => {
        console.log('Inventory API response:', res);
        console.log('Inventory data:', res.data);
        // Handle paginated response - return the results array
        return res.data.results || res.data;
      });
    },
    {
      retry: 1,
      refetchOnWindowFocus: true,
      refetchInterval: 30000, // Refetch every 30 seconds
      staleTime: 10000, // Consider data stale after 10 seconds
      onError: (error) => {
        console.error('Inventory API error:', error);
      }
    }
  );

  // Group inventory items by type and date
  const groupInventoryItems = (items) => {
    if (!Array.isArray(items)) return [];
    
    const grouped = {};
    
    items.forEach(item => {
      // Create a unique key based on item type, chicken type (for chicken items), custom item name (for custom items), and delivery date
      let key;
      if (item.item_type === 'chicken') {
        key = `${item.item_type}_${item.chicken_type || 'unknown'}_${item.delivery_date}_${item.owner_type}`;
      } else {
        key = `${item.item_type}_${item.custom_item_name || 'unknown'}_${item.delivery_date}_${item.owner_type}`;
      }
      
      if (!grouped[key]) {
        // Create a new grouped item
        grouped[key] = {
          ...item,
          id: item.id, // Keep real numeric ID for operations
          group_key: key, // Separate key for rendering uniqueness
          original_ids: [item.id], // Keep track of original IDs
          number_of_packets: item.number_of_packets,
          total_pieces: item.total_pieces,
          total_weight: item.total_weight,
          is_grouped: false
        };
      } else {
        // Add to existing grouped item
        grouped[key].number_of_packets += item.number_of_packets;
        grouped[key].total_pieces += item.total_pieces;
        grouped[key].total_weight += (item.total_weight || 0);
        grouped[key].original_ids.push(item.id);
        grouped[key].is_grouped = true;
      }
    });
    
    return Object.values(grouped);
  };

  // Store original ungrouped data for grouped updates
  const originalInventoryData = Array.isArray(inventoryData) ? inventoryData : [];
  
  // Ensure inventory is always an array and group items
  let inventory = groupInventoryItems(inventoryData);
  
  // Sort by date if enabled
  if (sortByDate) {
    inventory = inventory.sort((a, b) => {
      const dateA = new Date(a.delivery_date);
      const dateB = new Date(b.delivery_date);
      return dateA - dateB; // Sort from oldest to newest
    });
  }

  // Fetch custom items for filter
  const { data: customItemsData } = useQuery(
    'custom-inventory-items',
    () => inventoryAPI.getCustomItems().then(res => res.data),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  // Ensure custom items is always an array
  const customItems = Array.isArray(customItemsData) ? customItemsData : [];
  
  const { data: summary = {} } = useQuery(
    ['inventory-summary', filters], 
    () => inventoryAPI.summary({
      owner_type: filters.ownerType !== 'all' ? filters.ownerType : undefined,
      chicken_type: filters.chickenType || undefined,
      custom_item_name: filters.customItemName || undefined,
      from_date: filters.dateFrom || undefined,
      to_date: filters.dateTo || undefined,
    }).then(res => {
      console.log('Inventory summary response:', res);
      return res.data;
    }),
    {
      retry: 1,
      refetchOnWindowFocus: true,
      refetchInterval: 30000, // Refetch every 30 seconds
      staleTime: 10000, // Consider data stale after 10 seconds
      onError: (error) => {
        console.error('Inventory summary API error:', error);
      }
    }
  );

  const createMutation = useMutation(
    (data) => inventoryAPI.createItem(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('inventory');
        queryClient.invalidateQueries('inventory-summary');
        queryClient.invalidateQueries('inventory-items-for-sales');
        toast.success('تم إضافة المخزون بنجاح');
        setShowForm(false);
      },
      onError: (error) => {
        console.error('Create inventory error:', error);
        toast.error('حدث خطأ أثناء إضافة المخزون');
      }
    }
  );

  const updateMutation = useMutation(
    ({ id, data }) => inventoryAPI.updateItem(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('inventory');
        queryClient.invalidateQueries('inventory-summary');
        queryClient.invalidateQueries('inventory-items-for-sales');
        toast.success('تم تحديث المخزون بنجاح');
        setEditingItem(null);
        setShowForm(false);
      },
      onError: (error) => {
        console.error('Update inventory error:', error);
        toast.error('حدث خطأ أثناء تحديث المخزون');
      }
    }
  );

  const deleteMutation = useMutation(
    (id) => inventoryAPI.deleteItem(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('inventory');
        queryClient.invalidateQueries('inventory-summary');
        queryClient.invalidateQueries('inventory-items-for-sales');
        toast.success('تم حذف المخزون بنجاح');
      },
      onError: (error) => {
        console.error('Delete inventory error:', error);
        toast.error('حدث خطأ أثناء حذف المخزون');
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
    console.log('🔍 handleSubmit called with editingItem:', editingItem);
    if (editingItem) {
      if (editingItem.is_grouped_edit) {
        // Handle grouped item update
        console.log('🔍 Handling grouped update with IDs:', editingItem.original_ids);
        handleGroupedUpdate(editingItem.original_ids, formData);
      } else {
        // Ensure we're using a valid numeric ID, not a grouped key
        const itemId = editingItem.original_ids ? editingItem.original_ids[0] : editingItem.id;
        console.log('🔍 Handling single item update with ID:', itemId);
        updateMutation.mutate({ id: itemId, data: formData });
      }
    } else {
      console.log('🔍 Creating new item');
      createMutation.mutate(formData);
    }
  };

  const handleGroupedUpdate = async (originalIds, formData) => {
    try {
      console.log('🔍 Starting grouped update with original IDs:', originalIds);
      
      // Calculate the ratio of the new total to the old total
      const oldTotal = editingItem.number_of_packets;
      const newTotal = formData.number_of_packets;
      const ratio = newTotal / oldTotal;

      console.log('🔍 Update ratio:', ratio, 'oldTotal:', oldTotal, 'newTotal:', newTotal);

      // Update each original item proportionally
      const updatePromises = originalIds.map(async (id) => {
        // Get the original item data to calculate proportional values
        const originalItem = originalInventoryData.find(item => item.id === id);
        if (!originalItem) {
          console.error('🔍 Original item not found for ID:', id);
          return;
        }

        const updatedData = {
          ...formData,
          number_of_packets: Math.round(originalItem.number_of_packets * ratio),
          // Keep other fields the same as the form data
        };

        console.log('🔍 Updating item ID:', id, 'with data:', updatedData);
        return inventoryAPI.updateItem(id, updatedData);
      });

      await Promise.all(updatePromises);
      
      // Invalidate queries to refresh the data
      queryClient.invalidateQueries('inventory');
      queryClient.invalidateQueries('inventory-summary');
      queryClient.invalidateQueries('inventory-items-for-sales');
      
      toast.success('تم تحديث المجموعة بنجاح');
      setEditingItem(null);
      setShowForm(false);
    } catch (error) {
      console.error('Grouped update error:', error);
      toast.error('حدث خطأ أثناء تحديث المجموعة');
    }
  };

  const handleEdit = (item) => {
    if (item.is_grouped) {
      // For grouped items, create a combined item for editing
      const combinedItem = {
        ...item,
        // Use the first item's details for the form, but with summed quantities
        id: item.original_ids[0], // Use first ID for the form
        original_ids: item.original_ids, // Keep track of all IDs
        is_grouped_edit: true // Flag to indicate this is a grouped edit
      };
      console.log('🔍 Editing grouped item with combined data:', combinedItem);
      setEditingItem(combinedItem);
    } else {
      console.log('🔍 Editing single item:', item);
      setEditingItem(item);
    }
    setShowForm(true);
  };

  const handleDelete = (id) => {
    // Find the item to check if it's grouped
    const item = inventory.find(item => item.id === id);
    if (item && item.is_grouped) {
      alert('لا يمكن حذف العناصر المجمعة من هذا الزر. استخدم زر حذف المجموعة.');
      return;
    }
    
    if (window.confirm('هل أنت متأكد من حذف هذا العنصر؟')) {
      console.log('🔍 Deleting item with ID:', id);
      deleteMutation.mutate(id);
    }
  };

  const handleDeleteGroup = async (groupedItem) => {
    if (!groupedItem || !Array.isArray(groupedItem.original_ids) || groupedItem.original_ids.length === 0) {
      return;
    }
    if (!window.confirm(`هل أنت متأكد من حذف هذه المجموعة (${groupedItem.original_ids.length} عنصر)؟`)) {
      return;
    }
    try {
      console.log('🔍 Deleting grouped items with IDs:', groupedItem.original_ids);
      await Promise.all(
        groupedItem.original_ids.map((originalId) => inventoryAPI.deleteItem(originalId))
      );
      queryClient.invalidateQueries('inventory');
      queryClient.invalidateQueries('inventory-summary');
      queryClient.invalidateQueries('inventory-items-for-sales');
      toast.success('تم حذف المجموعة بنجاح');
    } catch (error) {
      console.error('Delete grouped inventory error:', error);
      toast.error('حدث خطأ أثناء حذف المجموعة');
    }
  };

  const handleOpenDeleteSingleFromGroup = (groupedItem) => {
    setDeleteSingleFromGroup(groupedItem);
  };

  const handleDeleteSingleItem = async (id) => {
    if (!id) return;
    if (!window.confirm('هل أنت متأكد من حذف هذا العنصر من المجموعة؟')) return;
    try {
      await inventoryAPI.deleteItem(id);
      queryClient.invalidateQueries('inventory');
      queryClient.invalidateQueries('inventory-summary');
      queryClient.invalidateQueries('inventory-items-for-sales');
      toast.success('تم حذف العنصر بنجاح');
      // Remove the deleted id from the modal state to update the list
      setDeleteSingleFromGroup((prev) => {
        if (!prev) return prev;
        return { ...prev, original_ids: prev.original_ids.filter((oid) => oid !== id) };
      });
    } catch (error) {
      console.error('Delete single inventory error:', error);
      toast.error('حدث خطأ أثناء حذف العنصر');
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      ownerType: 'all',
      chickenType: '',
      dateFrom: '',
      dateTo: '',
      searchText: ''
    });
  };

  // Column settings functions
  const toggleColumn = (column) => {
    setColumnSettings(prev => {
      const newSettings = {
        ...prev,
        [column]: !prev[column]
      };
      // Save to localStorage
      localStorage.setItem('inventory-column-settings', JSON.stringify(newSettings));
      return newSettings;
    });
  };

  const resetColumnSettings = () => {
    const defaultSettings = {
      itemName: true,
      itemType: true,
      chickenType: true,
      customItemName: true,
      quantity: true,
      totalPieces: true,
      totalWeight: true,
      ownerType: true,
      deliveryDate: true,
      actions: true
    };
    setColumnSettings(defaultSettings);
    // Save to localStorage
    localStorage.setItem('inventory-column-settings', JSON.stringify(defaultSettings));
  };

  // Print and export functions
  const handlePrint = async (printData) => {
    try {
      if (printData.exportType === 'word') {
        await printService.exportToWord(printData, 'inventory');
        toast.success('تم تصدير البيانات إلى ملف Word بنجاح');
      } else {
        await printService.printTable(printData, 'inventory');
        toast.success('تم إرسال البيانات للطباعة بنجاح');
      }
      setShowPrintModal(false);
    } catch (error) {
      console.error('Print/Export error:', error);
      toast.error('حدث خطأ أثناء الطباعة أو التصدير');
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
        <h1 className="text-2xl font-bold text-gray-800">إدارة المخزون</h1>
        <div className="flex gap-2">
          <button
            onClick={() => {
              const newSortByDate = !sortByDate;
              setSortByDate(newSortByDate);
              localStorage.setItem('inventory-date-sorting', JSON.stringify(newSortByDate));
            }}
            className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${
              sortByDate 
                ? 'bg-blue-600 text-white hover:bg-blue-700' 
                : 'bg-gray-600 text-white hover:bg-gray-700'
            }`}
          >
            <Calendar size={20} />
            {sortByDate ? 'ترتيب حسب التاريخ' : 'ترتيب عادي'}
          </button>
          <button
            onClick={() => setShowColumnSettings(!showColumnSettings)}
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
            إضافة مخزون جديد
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">إجمالي الأصناف</h3>
          <p className="text-2xl font-bold text-blue-600">
            {summary.total_items || 0}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">إجمالي الكراتين</h3>
          <p className="text-2xl font-bold text-green-600">
            {summary.total_packets || 0}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">إجمالي الوزن</h3>
          <p className="text-2xl font-bold text-purple-600">
            {summary.total_weight ? `${summary.total_weight} كجم` : '0 كجم'}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">نوع الملكية</label>
            <select
              value={filters.ownerType}
              onChange={(e) => handleFilterChange('ownerType', e.target.value)}
              className="input-field"
            >
              <option value="all">الكل</option>
              <option value="الملك">الملك</option>
              <option value="الكفيل">الكفيل</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">نوع الدجاج</label>
            <select
              value={filters.chickenType}
              onChange={(e) => handleFilterChange('chickenType', e.target.value)}
              className="input-field"
            >
              <option value="">الكل</option>
              <option value="0.8 kg">0.8 kg</option>
              <option value="1.0 kg">1.0 kg</option>
              <option value="1.2 kg">1.2 kg</option>
              <option value="1.5 kg">1.5 kg</option>
              <option value="1.7 kg">1.7 kg</option>
              <option value="1.8 kg">1.8 kg</option>
              <option value="2.0 kg">2.0 kg</option>
              <option value="2.2 kg">2.2 kg</option>
              <option value="2.5 kg">2.5 kg</option>
              <option value="3.0 kg">3.0 kg</option>
              <option value="custom">أخرى - وزن مخصص</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">المنتج المخصص</label>
            <select
              value={filters.customItemName}
              onChange={(e) => handleFilterChange('customItemName', e.target.value)}
              className="input-field"
            >
              <option value="">الكل</option>
              {customItems.map(item => (
                <option key={item.id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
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
        <InventoryForm
          onSubmit={handleSubmit}
          initialData={editingItem}
          onCancel={() => {
            setShowForm(false);
            setEditingItem(null);
          }}
        />
      )}

      {/* Inventory List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">قائمة المخزون</h2>
        </div>

        {/* Column Settings Modal */}
        {showColumnSettings && (
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="itemName"
                  checked={columnSettings.itemName}
                  onChange={() => toggleColumn('itemName')}
                  className="rounded"
                />
                <label htmlFor="itemName" className="text-sm text-gray-700">اسم الصنف</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="itemType"
                  checked={columnSettings.itemType}
                  onChange={() => toggleColumn('itemType')}
                  className="rounded"
                />
                <label htmlFor="itemType" className="text-sm text-gray-700">النوع</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="chickenType"
                  checked={columnSettings.chickenType}
                  onChange={() => toggleColumn('chickenType')}
                  className="rounded"
                />
                <label htmlFor="chickenType" className="text-sm text-gray-700">نوع الدجاج</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="customItemName"
                  checked={columnSettings.customItemName}
                  onChange={() => toggleColumn('customItemName')}
                  className="rounded"
                />
                <label htmlFor="customItemName" className="text-sm text-gray-700">اسم المنتج المخصص</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="quantity"
                  checked={columnSettings.quantity}
                  onChange={() => toggleColumn('quantity')}
                  className="rounded"
                />
                <label htmlFor="quantity" className="text-sm text-gray-700">الكمية</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="totalPieces"
                  checked={columnSettings.totalPieces}
                  onChange={() => toggleColumn('totalPieces')}
                  className="rounded"
                />
                <label htmlFor="totalPieces" className="text-sm text-gray-700">إجمالي القطع</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="totalWeight"
                  checked={columnSettings.totalWeight}
                  onChange={() => toggleColumn('totalWeight')}
                  className="rounded"
                />
                <label htmlFor="totalWeight" className="text-sm text-gray-700">إجمالي الوزن</label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="ownerType"
                  checked={columnSettings.ownerType}
                  onChange={() => toggleColumn('ownerType')}
                  className="rounded"
                />
                <label htmlFor="ownerType" className="text-sm text-gray-700">نوع المالك</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="deliveryDate"
                  checked={columnSettings.deliveryDate}
                  onChange={() => toggleColumn('deliveryDate')}
                  className="rounded"
                />
                <label htmlFor="deliveryDate" className="text-sm text-gray-700">تاريخ التسليم</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="actions"
                  checked={columnSettings.actions}
                  onChange={() => toggleColumn('actions')}
                  className="rounded"
                />
                <label htmlFor="actions" className="text-sm text-gray-700">الإجراءات</label>
              </div>
              <button
                onClick={resetColumnSettings}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                إعادة تعيين
              </button>
            </div>
          </div>
        )}
        
        {isLoading ? (
          <div className="p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">جاري التحميل...</p>
          </div>
        ) : inventory.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            لا توجد عناصر مخزون لعرضها
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {columnSettings.itemName && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      اسم الصنف
                    </th>
                  )}
                  {columnSettings.itemType && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      النوع
                    </th>
                  )}
                  {columnSettings.chickenType && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      نوع الدجاج
                    </th>
                  )}
                  {columnSettings.customItemName && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      اسم المنتج المخصص
                    </th>
                  )}
                  {columnSettings.quantity && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      الكمية
                    </th>
                  )}
                  {columnSettings.totalPieces && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      إجمالي القطع
                    </th>
                  )}
                  {columnSettings.totalWeight && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      إجمالي الوزن
                    </th>
                  )}

                  {columnSettings.ownerType && (
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      نوع المالك
                    </th>
                  )}
                  {columnSettings.deliveryDate && (
                    <th className={`px-6 py-3 text-right text-xs font-medium uppercase tracking-wider ${
                      sortByDate 
                        ? 'text-blue-600 bg-blue-50' 
                        : 'text-gray-500'
                    }`}>
                      <div className="flex items-center justify-end gap-1">
                        {sortByDate && <Calendar size={12} />}
                        تاريخ التسليم
                      </div>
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
                {inventory.map((item) => (
                  <tr key={item.group_key || item.id} className={`hover:bg-gray-50 ${item.is_grouped ? 'bg-blue-50' : ''}`}>
                    {columnSettings.itemName && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{item.item_name}</div>
                      </td>
                    )}
                    {columnSettings.itemType && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {item.item_type === 'chicken' ? 'دجاج كامل' : 'منتج مخصص'}
                        </span>
                      </td>
                    )}
                    {columnSettings.chickenType && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {item.item_type === 'chicken' ? (item.chicken_type || '-') : '-'}
                      </td>
                    )}
                    {columnSettings.customItemName && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {item.item_type === 'custom' ? (item.custom_item_name || '-') : '-'}
                      </td>
                    )}
                    {columnSettings.quantity && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex items-center gap-2">
                          <span>{item.number_of_packets} كارتون</span>
                          {item.is_grouped && (
                            <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                              مجمع ({item.original_ids.length} عنصر)
                            </span>
                          )}
                        </div>
                      </td>
                    )}
                    {columnSettings.totalPieces && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div>{item.total_pieces} قطعة</div>
                      </td>
                    )}
                    {columnSettings.totalWeight && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div>{item.total_weight ? `${item.total_weight} كجم` : '-'}</div>
                      </td>
                    )}

                    {columnSettings.ownerType && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                          {item.owner_type}
                        </span>
                      </td>
                    )}
                    {columnSettings.deliveryDate && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(item.delivery_date).toLocaleDateString('ar-EG')}
                      </td>
                    )}
                    {columnSettings.actions && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2 space-x-reverse">
                          <button
                            onClick={() => handleEdit(item)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            {item.is_grouped ? 'تعديل المجموعة' : 'تعديل'}
                          </button>
                          {!item.is_grouped ? (
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              حذف
                            </button>
                          ) : (
                            <div className="flex gap-3">
                              <button
                                onClick={() => handleOpenDeleteSingleFromGroup(item)}
                                className="text-red-600 hover:text-red-900"
                              >
                                حذف عنصر
                              </button>
                              <button
                                onClick={() => handleDeleteGroup(item)}
                                className="text-red-600 hover:text-red-900"
                              >
                                حذف المجموعة
                              </button>
                            </div>
                          )}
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

      {/* Delete single item from grouped row Modal */}
      {deleteSingleFromGroup && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-lg p-6">
            <h3 className="text-lg font-semibold mb-4">حذف عنصر من المجموعة</h3>
            <p className="text-sm text-gray-600 mb-4">اختر العنصر الذي تريد حذفه من هذه المجموعة.</p>
            <div className="max-h-60 overflow-y-auto border rounded">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-right">المعرف</th>
                    <th className="px-3 py-2 text-right">الاسم/النوع</th>
                    <th className="px-3 py-2 text-right">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {originalInventoryData
                    .filter((orig) => deleteSingleFromGroup.original_ids.includes(orig.id))
                    .map((orig) => (
                      <tr key={orig.id} className="border-b">
                        <td className="px-3 py-2">{orig.id}</td>
                        <td className="px-3 py-2">
                          {orig.item_type === 'chicken' ? orig.chicken_type : (orig.custom_item_name || 'مخصص')}
                        </td>
                        <td className="px-3 py-2">
                          <button
                            onClick={() => handleDeleteSingleItem(orig.id)}
                            className="text-red-600 hover:text-red-800"
                          >
                            حذف هذا العنصر
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setDeleteSingleFromGroup(null)}
                className="btn-secondary"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Modal */}
      <InventoryPrintModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        inventory={inventory}
        onPrint={handlePrint}
      />
    </div>
  );
};

export default Inventory;
