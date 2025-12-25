import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';
import { Plus, RefreshCw, TrendingUp, TrendingDown, Wallet, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { financialFundAPI } from '../services/api';
import { formatCurrency } from '../utils/formatters';

const FinancialFund = () => {
  const { isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({
    type: 'إيداع',
    amount: '',
    notes: ''
  });

  const queryClient = useQueryClient();

  // Load financial data
  const { data: financialData = {}, isLoading, error } = useQuery(
    'financial-fund',
    () => financialFundAPI.summary().then(res => {
      console.log('🔍 Financial Fund API Response:', res);
      console.log('💰 Financial Data:', res.data);
      return res.data;
    }),
    {
      retry: 1,
      refetchOnWindowFocus: true,
      refetchInterval: 5000, // Refetch every 5 seconds
      staleTime: 0, // Consider data stale immediately
      onError: (error) => {
        console.error('Error loading financial data:', error);
      }
    }
  );

  // Load transactions
  const { data: transactionsData } = useQuery(
    'financial-transactions',
    () => financialFundAPI.getTransactions().then(res => {
      console.log('Transactions API response:', res);
      console.log('Transactions data:', res.data);
      // Handle paginated response - return the results array
      return res.data.results || res.data;
    }),
    {
      retry: 1,
      refetchOnWindowFocus: true,
      refetchInterval: 5000, // Refetch every 5 seconds
      staleTime: 0, // Consider data stale immediately
      onError: (error) => {
        console.error('Error loading transactions:', error);
      }
    }
  );

  // Ensure transactions is always an array
  const transactions = Array.isArray(transactionsData) ? transactionsData : [];

  const addTransactionMutation = useMutation(
    (data) => financialFundAPI.createTransaction(data),
    {
    onSuccess: () => {
      toast.success('تم إضافة المعاملة بنجاح');
      // Invalidate and refetch queries immediately
      queryClient.invalidateQueries('financial-fund');
      queryClient.invalidateQueries('financial-transactions');
      queryClient.refetchQueries('financial-fund');
      queryClient.refetchQueries('financial-transactions');
      clearForm();
    },
    onError: () => {
      toast.error('حدث خطأ أثناء إضافة المعاملة');
    }
  });

  const deleteTransactionMutation = useMutation(
    (id) => financialFundAPI.deleteTransaction(id),
    {
      onSuccess: () => {
        toast.success('تم حذف المعاملة بنجاح');
        // Invalidate and refetch queries immediately
        queryClient.invalidateQueries('financial-fund');
        queryClient.invalidateQueries('financial-transactions');
        queryClient.refetchQueries('financial-fund');
        queryClient.refetchQueries('financial-transactions');
      },
      onError: () => {
        toast.error('حدث خطأ أثناء حذف المعاملة');
      }
    }
  );

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.notes.trim()) {
      toast.error('الرجاء إدخال الملاحظات');
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('الرجاء إدخال مبلغ صحيح');
      return;
    }

    addTransactionMutation.mutate(formData);
  };

  const clearForm = () => {
    setFormData({
      type: 'إيداع',
      amount: '',
      notes: ''
    });
  };

  const handleDeleteTransaction = (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذه المعاملة؟')) {
      deleteTransactionMutation.mutate(id);
    }
  };

  const SummaryCard = ({ title, value, icon: Icon, color = "bg-primary-600", isBalance = false }) => {
    const getColorClass = () => {
      if (isBalance && financialData && financialData.currentBalance !== undefined) {
        return financialData.currentBalance >= 0 ? 'bg-green-600' : 'bg-red-600';
      }
      return color;
    };

    return (
      <div className={`${getColorClass()} rounded-lg shadow-lg p-6 text-white`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-lg font-medium opacity-90">{title}</p>
            <p className="text-3xl font-bold mt-2">{value}</p>
          </div>
          <Icon size={32} className="opacity-80" />
        </div>
      </div>
    );
  };

  const TransactionTable = ({ data }) => {
    if (!data || data.length === 0) {
      return (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6 text-center text-gray-500">
            لا توجد معاملات مالية
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">📊 سجل المعاملات المالية</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  النوع
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  المبلغ
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  التاريخ
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  الملاحظات
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  الإجراءات
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {data.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      transaction.type === 'إيداع'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {transaction.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold">
                    {parseFloat(transaction.amount).toLocaleString()} د.ع
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(transaction.date).toLocaleDateString('en-US')}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {transaction.notes}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <button
                      onClick={() => handleDeleteTransaction(transaction.id)}
                      disabled={deleteTransactionMutation.isLoading}
                      className="text-red-600 hover:text-red-900 transition-colors duration-200 p-1 rounded"
                      title="حذف المعاملة"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">💼 الصندوق المالي</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <SummaryCard
          title="💰 الرصيد الحالي"
          value={financialData && financialData.current_balance ? `${financialData.current_balance.toLocaleString()} د.ع` : '0 د.ع'}
          icon={Wallet}
          isBalance={true}
        />
        <SummaryCard
          title="📈 إجمالي المبيعات (المدفوع)"
          value={financialData && financialData.total_sales ? `${financialData.total_sales.toLocaleString()} د.ع` : '0 د.ع'}
          icon={TrendingUp}
          color="bg-blue-600"
        />
        <SummaryCard
          title="💸 إجمالي المصروفات"
          value={financialData && financialData.total_expenses ? `${financialData.total_expenses.toLocaleString()} د.ع` : '0 د.ع'}
          icon={TrendingDown}
          color="bg-red-600"
        />
      </div>

      {/* Manual Transaction Input */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
        <h2 className="text-xl font-bold text-gray-800 mb-6">إضافة معاملة مالية</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">النوع:</label>
              <select
                value={formData.type}
                onChange={(e) => handleInputChange('type', e.target.value)}
                className="input-field"
              >
                <option value="إيداع">إيداع</option>
                <option value="سحب">سحب</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">المبلغ:</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.amount}
                onChange={(e) => handleInputChange('amount', e.target.value)}
                placeholder="أدخل المبلغ"
                className="input-field"
              />
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">الملاحظات:</label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="أدخل الملاحظات"
                className="input-field"
              />
            </div>
          </div>
          
          <div className="flex gap-4">
            <button
              type="submit"
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors duration-200"
              disabled={addTransactionMutation.isLoading}
            >
              <Plus size={20} />
              {addTransactionMutation.isLoading ? 'جاري الإضافة...' : 'إضافة'}
            </button>
            
            <button
              type="button"
              onClick={clearForm}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors duration-200"
            >
              <RefreshCw size={20} />
              مسح
            </button>
          </div>
        </form>
      </div>

      {/* Transactions Table */}
      <TransactionTable data={transactions} />
    </div>
  );
};

export default FinancialFund;
