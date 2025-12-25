import React, { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';
import { Download, RefreshCw, TrendingUp, TrendingDown, DollarSign, Package, ShoppingCart, FileText, Search, Filter, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { reportsAPI } from '../services/api';
import wordTemplateService from '../services/wordTemplateService';

const Reports = () => {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });

  // Filter states for each report section
  const [salesFilters, setSalesFilters] = useState({
    search: '',
    customerName: '',
    paymentMethod: '',
    minAmount: '',
    maxAmount: ''
  });

  const [purchasesFilters, setPurchasesFilters] = useState({
    search: '',
    supplierName: '',
    paymentStatus: '',
    minAmount: '',
    maxAmount: ''
  });

  const [expensesFilters, setExpensesFilters] = useState({
    search: '',
    category: '',
    minAmount: '',
    maxAmount: ''
  });

  const [inventoryFilters, setInventoryFilters] = useState({
    search: '',
    itemType: '',
    ownerType: '',
    minQuantity: '',
    maxQuantity: ''
  });

  console.log('🔍 Reports dateRange:', dateRange);

  const { data: salesResp, isLoading: salesLoading } = useQuery(
    ['sales-report', dateRange], 
    () => reportsAPI.getSalesReport(dateRange),
    {
      onSuccess: (data) => {
        console.log('✅ Sales Report API response:', data);
        console.log('📊 Sales data:', data?.data);
      },
      onError: (error) => {
        console.error('❌ Sales Report API error:', error);
      }
    }
  );

  const { data: purchasesResp, isLoading: purchasesLoading } = useQuery(
    ['purchases-report', dateRange], 
    () => reportsAPI.getPurchasesReport(dateRange),
    {
      onSuccess: (data) => {
        console.log('✅ Purchases Report API response:', data);
        console.log('📊 Purchases data:', data?.data);
      },
      onError: (error) => {
        console.error('❌ Purchases Report API error:', error);
      }
    }
  );

  const { data: expensesResp, isLoading: expensesLoading } = useQuery(
    ['expenses-report', dateRange], 
    () => reportsAPI.getExpensesReport(dateRange)
  );

  const { data: inventoryResp, isLoading: inventoryLoading } = useQuery(
    ['inventory-report', dateRange], 
    () => reportsAPI.getInventoryReport(dateRange),
    {
      onSuccess: (data) => {
        console.log('✅ Inventory Report API response:', data);
        console.log('📊 Inventory data:', data?.data);
      },
      onError: (error) => {
        console.error('❌ Inventory Report API error:', error);
      }
    }
  );

  const { data: financialResp, isLoading: summaryLoading } = useQuery(
    ['financial-summary', dateRange], 
    () => reportsAPI.getFinancialSummary(dateRange)
  );

  const { data: profitLossResp, isLoading: profitLossLoading } = useQuery(
    ['profit-loss', dateRange], 
    () => reportsAPI.getProfitLossReport(dateRange),
    {
      onSuccess: (data) => {
        console.log('✅ Profit/Loss Report API response:', data);
        console.log('📊 Profit/Loss data:', data?.data);
      },
      onError: (error) => {
        console.error('❌ Profit/Loss Report API error:', error);
      }
    }
  );

  console.log('🔍 Date range for profit/loss:', dateRange);

  // Normalize backend responses
  const salesData = salesResp?.data ? {
    items: salesResp.data.sales_data || [],
    totalSales: salesResp.data.summary?.total_amount || 0,
    totalOrders: salesResp.data.summary?.sales_count || 0,
    averageOrderValue: (salesResp.data.summary?.total_amount || 0) && (salesResp.data.summary?.sales_count || 0)
      ? (Number(salesResp.data.summary.total_amount) / Number(salesResp.data.summary.sales_count))
      : 0,
    totalPaid: salesResp.data.summary?.total_paid || 0,
  } : null;

  const purchasesData = purchasesResp?.data ? {
    items: purchasesResp.data.shipments_data || [],
    totalPurchases: purchasesResp.data.summary?.totalPurchases || 0,
    totalShipments: purchasesResp.data.summary?.totalShipments || 0,
    totalWeight: purchasesResp.data.summary?.totalWeight || 0,
    totalPaid: purchasesResp.data.summary?.totalPaid || 0,
  } : null;

  const expensesData = expensesResp?.data ? {
    items: expensesResp.data.expenses_data || [],
    totalExpenses: expensesResp.data.summary?.total_amount || 0,
    totalCount: expensesResp.data.summary?.expenses_count || 0,
    averageExpense: (expensesResp.data.summary?.total_amount || 0) && (expensesResp.data.summary?.expenses_count || 0)
      ? (Number(expensesResp.data.summary.total_amount) / Number(expensesResp.data.summary.expenses_count))
      : 0,
    highestExpense: (expensesResp.data.category_summary || [])
      .reduce((max, c) => Math.max(max, Number(c.total || 0)), 0),
  } : null;

  const inventoryData = inventoryResp?.data ? {
    items: inventoryResp.data.items || [],
    totalItems: inventoryResp.data.totalItems || 0,
    totalWeight: inventoryResp.data.totalWeight || 0,
    totalValue: inventoryResp.data.totalValue || 0,
    categoriesCount: inventoryResp.data.categoriesCount || 0,
  } : null;

  console.log('🔍 Normalized inventory data:', inventoryData);

  const profitLossData = profitLossResp?.data ? {
    sales: profitLossResp.data.revenue?.total || 0,
    totalRevenue: profitLossResp.data.revenue?.total || 0,
    purchases: profitLossResp.data.purchases?.total || 0,
    operationalExpenses: profitLossResp.data.expenses?.operational || 0,
    totalExpenses: profitLossResp.data.expenses?.total || 0,
    netProfit: profitLossResp.data.profit?.net_profit || 0,
    profitMargin: profitLossResp.data.profit?.profit_margin || 0,
  } : null;

  console.log('🔍 Raw profit/loss response:', profitLossResp?.data);
  console.log('🔍 Purchases data from API:', profitLossResp?.data?.purchases);
  console.log('🔍 Normalized profit/loss data:', profitLossData);

  const financialSummary = financialResp?.data ? (() => {
    const s = financialResp.data.summary || {};
    const totalRevenue = Number(s.totalSales || 0) + Number(s.totalDeposits || 0);
    const totalExpenses = Number(s.totalExpenses || 0) + Number(s.totalWithdrawals || 0);
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
    return {
      totalRevenue,
      totalExpenses,
      netProfit,
      profitMargin,
    };
  })() : null;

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

  const handleDateChange = (field, value) => {
    setDateRange(prev => ({ ...prev, [field]: value }));
  };

  const handleRefreshReports = () => {
    // Invalidate and refetch all report queries
    queryClient.invalidateQueries(['sales-report']);
    queryClient.invalidateQueries(['purchases-report']);
    queryClient.invalidateQueries(['expenses-report']);
    queryClient.invalidateQueries(['inventory-report']);
    queryClient.invalidateQueries(['financial-summary']);
    queryClient.invalidateQueries(['profit-loss']);
    
    toast.success('تم تحديث التقارير بنجاح');
  };

  const handleExportReport = async (reportType) => {
    if (reportType === 'الكل') {
      try {
        // Show loading toast
        const loadingToast = toast.loading('جاري إنشاء التقرير الشامل...');
        
        // Prepare data for comprehensive export
        const exportData = {
          dateRange: dateRange,
          salesData: salesData,
          purchasesData: purchasesData,
          expensesData: expensesData,
          inventoryData: inventoryData,
          financialSummary: financialSummary,
          profitLossData: profitLossData,
          exportDate: new Date().toLocaleDateString('ar-SA'),
          systemName: 'مذبح الدجاج - النبراس'
        };
        
        // Export comprehensive report as Word document
        await wordTemplateService.exportComprehensiveReport(exportData);
        
        // Dismiss loading toast and show success
        toast.dismiss(loadingToast);
        toast.success('تم تصدير التقرير الشامل بنجاح');
      } catch (error) {
        console.error('Error exporting comprehensive report:', error);
        toast.error('فشل في تصدير التقرير الشامل');
      }
    } else {
      try {
        // Show loading toast
        const loadingToast = toast.loading(`جاري إنشاء تقرير ${reportType}...`);
        
        let exportData = {
          dateRange: dateRange,
          exportDate: new Date().toLocaleDateString('ar-SA'),
          systemName: 'مذبح الدجاج - النبراس'
        };
        
        // Add specific data based on report type
        switch (reportType) {
          case 'المبيعات':
            exportData.salesData = salesData;
            break;
          case 'المشتريات':
            exportData.purchasesData = purchasesData;
            break;
          case 'المصروفات':
            exportData.expensesData = expensesData;
            break;
          case 'المخزون':
            exportData.inventoryData = inventoryData;
            break;
          case 'الملخص المالي':
            exportData.financialSummary = financialSummary;
            break;
          case 'الأرباح والخسائر':
            exportData.profitLossData = profitLossData;
            break;
        }
        
        // Export individual report as Word document
        await wordTemplateService.exportComprehensiveReport(exportData);
        
        // Dismiss loading toast and show success
        toast.dismiss(loadingToast);
        toast.success(`تم تصدير تقرير ${reportType} بنجاح`);
      } catch (error) {
        console.error(`Error exporting ${reportType} report:`, error);
        toast.error(`فشل في تصدير تقرير ${reportType}`);
      }
    }
  };

  const ReportTab = ({ title, icon: Icon, children, isLoading }) => (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center gap-3 mb-6">
        <Icon className="text-primary-600" size={24} />
        <h2 className="text-xl font-bold text-gray-800">{title}</h2>
      </div>
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">جاري التحميل...</div>
        </div>
      ) : (
        children
      )}
    </div>
  );

  const SummaryCard = ({ title, value, icon: Icon, color = "blue" }) => (
    <div className={`bg-${color}-50 border border-${color}-200 rounded-lg p-4`}>
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-${color}-600 text-sm font-medium`}>{title}</p>
          <p className={`text-${color}-900 text-2xl font-bold`}>{value}</p>
        </div>
        <Icon className={`text-${color}-500`} size={24} />
      </div>
    </div>
  );

  const DataTable = ({ data, columns, title }) => (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((column, index) => (
                <th key={index} className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data && data.length > 0 ? (
              data.map((row, rowIndex) => (
                <tr key={rowIndex} className="hover:bg-gray-50">
                  {columns.map((column, colIndex) => (
                    <td key={colIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {column.render ? column.render(row[column.key], row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-6 py-4 text-center text-gray-500">
                  لا توجد بيانات للعرض
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">📋 التقارير المالية الشاملة</h1>
        
        {/* Date Range Controls */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">من تاريخ:</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => handleDateChange('startDate', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">إلى تاريخ:</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => handleDateChange('endDate', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <button
                onClick={handleRefreshReports}
                className="w-full bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors duration-200"
              >
                <RefreshCw size={20} />
                تحديث التقارير
              </button>
            </div>
            <div>
              <button
                onClick={() => handleExportReport('الكل')}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors duration-200"
              >
                <Download size={20} />
                تصدير الكل
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Reports Tabs */}
      <div className="space-y-8">
        {/* Sales Report */}
        <ReportTab title="📈 تقرير المبيعات" icon={TrendingUp} isLoading={salesLoading}>
          {salesData && (
            <>
              <div className="flex justify-between items-center mb-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1">
                  <SummaryCard
                    title="إجمالي المبيعات المدفوعة"
                    value={`${Number(salesData.totalSales).toLocaleString() || 0} د.ع`}
                    icon={DollarSign}
                    color="green"
                  />
                  <SummaryCard
                    title="عدد الطلبات المدفوعة"
                    value={salesData.totalOrders || 0}
                    icon={FileText}
                    color="blue"
                  />
                  <SummaryCard
                    title="متوسط قيمة الطلب"
                    value={`${Number(salesData.averageOrderValue).toLocaleString() || 0} د.ع`}
                    icon={TrendingUp}
                    color="purple"
                  />
                  <SummaryCard
                    title="المدفوع"
                    value={`${Number(salesData.totalPaid).toLocaleString() || 0} د.ع`}
                    icon={DollarSign}
                    color="green"
                  />
                </div>
                <button
                  onClick={() => handleExportReport('المبيعات')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors duration-200 ml-4"
                >
                  <Download size={16} />
                  تصدير
                </button>
              </div>
              
              <DataTable
                data={salesData.items || []}
                columns={[
                  { key: 'sale_date', header: 'التاريخ', render: (value) => new Date(value).toLocaleDateString('en-GB') },
                  { key: 'customer_name', header: 'العميل' },
                  { key: 'items_count', header: 'عدد العناصر' },
                  { key: 'total_amount', header: 'الإجمالي', render: (value) => `${Number(value).toLocaleString()} د.ع` },
                  { key: 'paid_amount', header: 'المدفوع', render: (value) => `${Number(value).toLocaleString()} د.ع` },
                  { key: 'remaining_amount', header: 'المتبقي', render: (value) => `${Number(value).toLocaleString()} د.ع` },
                  { key: 'payment_method', header: 'طريقة الدفع' },
                ]}
                title="تفاصيل المبيعات"
              />
            </>
          )}
        </ReportTab>

        {/* Purchases Report */}
        <ReportTab title="🛒 تقرير المشتريات" icon={ShoppingCart} isLoading={purchasesLoading}>
          {purchasesData && (
            <>
              <div className="flex justify-between items-center mb-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1">
                  <SummaryCard
                    title="إجمالي المشتريات"
                    value={`${Number(purchasesData.totalPurchases).toLocaleString() || 0} د.ع`}
                    icon={DollarSign}
                    color="red"
                  />
                  <SummaryCard
                    title="عدد الشحنات"
                    value={purchasesData.totalShipments || 0}
                    icon={Package}
                    color="blue"
                  />
                  <SummaryCard
                    title="إجمالي الوزن"
                    value={`${Number(purchasesData.totalWeight).toFixed(2) || 0} كجم`}
                    icon={Package}
                    color="orange"
                  />
                  <SummaryCard
                    title="المدفوع"
                    value={`${Number(purchasesData.totalPaid).toLocaleString() || 0} د.ع`}
                    icon={DollarSign}
                    color="green"
                  />
                </div>
                <button
                  onClick={() => handleExportReport('المشتريات')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors duration-200 ml-4"
                >
                  <Download size={16} />
                  تصدير
                </button>
              </div>
              
              <DataTable
                data={purchasesData.items || []}
                columns={[
                  { key: 'shipment_date', header: 'التاريخ', render: (value) => new Date(value).toLocaleDateString('en-GB') },
                  { key: 'supplier_name', header: 'المورد' },
                  { key: 'number_of_chickens', header: 'عدد الدجاج' },
                  { key: 'total_weight', header: 'الوزن الإجمالي', render: (value) => `${Number(value)} كجم` },
                  { key: 'total_amount', header: 'الإجمالي', render: (value) => `${Number(value).toLocaleString()} د.ع` },
                  { key: 'paid_amount', header: 'المدفوع', render: (value) => `${Number(value).toLocaleString()} د.ع` },
                  { key: 'payment_status', header: 'حالة الدفع' }
                ]}
                title="تفاصيل المشتريات"
              />
            </>
          )}
        </ReportTab>

        {/* Expenses Report */}
        <ReportTab title="💸 تقرير المصروفات" icon={TrendingDown} isLoading={expensesLoading}>
          {expensesData && (
            <>
              <div className="flex justify-between items-center mb-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1">
                  <SummaryCard
                    title="إجمالي المصروفات"
                    value={`${Number(expensesData.totalExpenses).toLocaleString() || 0} د.ع`}
                    icon={DollarSign}
                    color="red"
                  />
                  <SummaryCard
                    title="عدد المصروفات"
                    value={expensesData.totalCount || 0}
                    icon={FileText}
                    color="blue"
                  />
                  <SummaryCard
                    title="متوسط المصروف"
                    value={`${Number(expensesData.averageExpense).toLocaleString() || 0} د.ع`}
                    icon={TrendingDown}
                    color="purple"
                  />
                  <SummaryCard
                    title="أعلى مصروف"
                    value={`${Number(expensesData.highestExpense).toLocaleString() || 0} د.ع`}
                    icon={TrendingDown}
                    color="red"
                  />
                </div>
                <button
                  onClick={() => handleExportReport('المصروفات')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors duration-200 ml-4"
                >
                  <Download size={16} />
                  تصدير
                </button>
              </div>
              
              <DataTable
                data={expensesData.items || []}
                columns={[
                  { key: 'expense_date', header: 'التاريخ', render: (value) => new Date(value).toLocaleDateString('en-GB') },
                  { key: 'category', header: 'الفئة' },
                  { key: 'description', header: 'الوصف' },
                  { key: 'amount', header: 'المبلغ', render: (value) => `${Number(value).toLocaleString()} د.ع` },
                  { key: 'receipt_number', header: 'رقم الإيصال' },
                  { key: 'remarks', header: 'ملاحظات' }
                ]}
                title="تفاصيل المصروفات"
              />
            </>
          )}
        </ReportTab>

        {/* Inventory Report */}
        <ReportTab title="📦 تقرير المخزون" icon={Package} isLoading={inventoryLoading}>
          {inventoryData && (
            <>
              <div className="flex justify-between items-center mb-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
                  <SummaryCard
                    title="إجمالي المخزون"
                    value={`${inventoryData.totalItems?.toLocaleString() || 0} قطعة`}
                    icon={Package}
                    color="blue"
                  />
                  <SummaryCard
                    title="إجمالي الوزن"
                    value={`${inventoryData.totalWeight?.toFixed(2) || 0} كجم`}
                    icon={Package}
                    color="green"
                  />
                  <SummaryCard
                    title="عدد الأصناف"
                    value={inventoryData.categoriesCount || 0}
                    icon={Package}
                    color="orange"
                  />
                </div>
                <button
                  onClick={() => handleExportReport('المخزون')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors duration-200 ml-4"
                >
                  <Download size={16} />
                  تصدير
                </button>
              </div>
              
              <DataTable
                data={inventoryData.items || []}
                columns={[
                  { key: 'item_name', header: 'اسم المنتج' },
                  { key: 'item_type', header: 'نوع المنتج', render: (value) => value === 'chicken' ? 'دجاج كامل' : 'منتج مخصص' },
                  { key: 'owner_type', header: 'نوع المالك' },
                  { key: 'number_of_packets', header: 'عدد الكراتين', render: (value) => `${value} كرتون` },
                  { key: 'total_pieces', header: 'إجمالي القطع', render: (value) => `${value} قطعة` },
                  { key: 'total_weight', header: 'الوزن الإجمالي', render: (value) => `${Number(value)} كجم` },
                  { key: 'created_date', header: 'التاريخ', render: (value) => new Date(value).toLocaleDateString('en-GB') }
                ]}
                title="تفاصيل المخزون"
              />
            </>
          )}
        </ReportTab>

        {/* Financial Summary */}
        <ReportTab title="💰 الملخص المالي" icon={DollarSign} isLoading={summaryLoading}>
          {financialSummary && (
            <>
              <div className="flex justify-between items-center mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 flex-1">
                  <SummaryCard
                    title="إجمالي الإيرادات"
                    value={`${Number(financialSummary.totalRevenue).toLocaleString() || 0} د.ع`}
                    icon={TrendingUp}
                    color="green"
                  />
                  <SummaryCard
                    title="إجمالي المصروفات"
                    value={`${Number(financialSummary.totalExpenses).toLocaleString() || 0} د.ع`}
                    icon={TrendingDown}
                    color="red"
                  />
                  <SummaryCard
                    title="صافي الربح"
                    value={`${Number(financialSummary.netProfit).toLocaleString() || 0} د.ع`}
                    icon={DollarSign}
                    color={financialSummary.netProfit >= 0 ? "green" : "red"}
                  />
                  <SummaryCard
                    title="نسبة الربحية"
                    value={`${Number(financialSummary.profitMargin).toFixed(2) || 0}%`}
                    icon={TrendingUp}
                    color={financialSummary.profitMargin >= 0 ? "green" : "red"}
                  />
                </div>
                <button
                  onClick={() => handleExportReport('الملخص المالي')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors duration-200 ml-4"
                >
                  <Download size={16} />
                  تصدير
                </button>
              </div>
            </>
          )}
        </ReportTab>

        {/* Profit & Loss */}
        <ReportTab title="📊 الأرباح والخسائر" icon={TrendingUp} isLoading={profitLossLoading}>
          {profitLossData && (
            <>
              <div className="flex justify-between items-center mb-6">
                <div className="space-y-6 flex-1">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-green-800 mb-4">الإيرادات</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-green-600">المبيعات:</span>
                          <span className="font-semibold">{profitLossData.sales?.toLocaleString() || 0} د.ع</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-green-600">إجمالي الإيرادات:</span>
                          <span className="font-bold text-lg">{profitLossData.totalRevenue?.toLocaleString() || 0} د.ع</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-red-800 mb-4">المصروفات</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-red-600">المشتريات:</span>
                          <span className="font-semibold">{profitLossData.purchases?.toLocaleString() || 0} د.ع</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-red-600">المصروفات التشغيلية:</span>
                          <span className="font-semibold">{profitLossData.operationalExpenses?.toLocaleString() || 0} د.ع</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-red-600">إجمالي المصروفات:</span>
                          <span className="font-bold text-lg">{profitLossData.totalExpenses?.toLocaleString() || 0} د.ع</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">النتيجة النهائية</h3>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">صافي الربح/الخسارة:</span>
                      <span className={`text-2xl font-bold ${profitLossData.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {profitLossData.netProfit?.toLocaleString() || 0} د.ع
                      </span>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-gray-600">نسبة الربحية:</span>
                      <span className={`text-xl font-semibold ${profitLossData.profitMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {profitLossData.profitMargin?.toFixed(2) || 0}%
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleExportReport('الأرباح والخسائر')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors duration-200 ml-4"
                >
                  <Download size={16} />
                  تصدير
                </button>
              </div>
            </>
          )}
        </ReportTab>
      </div>
    </div>
  );
};

export default Reports;
