import React from 'react';
import { useQuery } from 'react-query';
import { useAuth } from '../contexts/AuthContext';
import { reportsAPI } from '../services/api';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Truck,
  Users,
  Calendar,
  Plus,
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const Dashboard = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Test API connection first
  const { data: testData, error: testError, isLoading: testLoading } = useQuery(
    'test-connection',
    async () => {
      console.log('Testing API connection...');
              const response = await fetch('http://localhost:8000/api/reports/test/');
      console.log('Test response status:', response.status);
      const data = await response.json();
      console.log('Test response data:', data);
      return data;
    },
    {
      retry: false,
      refetchOnWindowFocus: false,
    }
  );

    const { data: dashboardData, isLoading, error } = useQuery(
    'dashboard-summary',
    async () => {
      console.log('Fetching dashboard data...');
      const response = await reportsAPI.dashboard();
      console.log('Dashboard response:', response);
      return response.data;
    },
    {
      refetchOnWindowFocus: true,
      refetchInterval: 30000, // Refetch every 30 seconds
      staleTime: 10000, // Consider data stale after 10 seconds
      // Provide default values when no data
      select: (data) => {
        console.log('Dashboard data received:', data);
        return data || {
          inventory: {
            total_packets: 0,
            total_pieces: 0,
            total_weight: 0,
            change_percentage: '0%',
            change_type: 'neutral',
          },
          sales: {
            total_amount: 0,
            monthly_amount: 0,
            yearly_amount: 0,
            total_count: 0,
            monthly_change_percentage: '0%',
            monthly_change_type: 'neutral',
            total_change_percentage: '0%',
            total_change_type: 'neutral',
          },
          expenses: {
            total_amount: 0,
            monthly_amount: 0,
            yearly_amount: 0,
            total_count: 0,
            monthly_change_percentage: '0%',
            monthly_change_type: 'neutral',
          },
          shipments: {
            pending_count: 0,
            delivered_count: 0,
            total_count: 0,
            pending_change: '0',
            pending_change_type: 'neutral',
          },
          profit: {
            total: 0,
            monthly: 0,
            yearly: 0,
            monthly_change_percentage: '0%',
            monthly_change_type: 'neutral',
          }
        }
      }
    }
  );

  // Fetch recent activity data
  const { data: recentActivity, isLoading: activityLoading, error: activityError } = useQuery(
    'recent-activity',
    async () => {
      console.log('Fetching recent activity...');
      const response = await reportsAPI.recentActivity();
      console.log('Recent activity response:', response);
      return response.data;
    },
    {
      refetchOnWindowFocus: true,
      refetchInterval: 30000, // Refetch every 30 seconds
      staleTime: 10000, // Consider data stale after 10 seconds
      onSuccess: (data) => {
        console.log('✅ Recent activity data received:', data);
      },
      onError: (error) => {
        console.error('❌ Recent activity error:', error);
      },
      select: (data) => {
        console.log('Recent activity data processed:', data);
        return data || [];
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

  console.log('Dashboard component render - testData:', testData, 'testError:', testError, 'testLoading:', testLoading);
  console.log('Dashboard component render - dashboardData:', dashboardData, 'error:', error, 'isLoading:', isLoading);

  // Show connection status
  if (testError) {
    return (
      <div className="p-6">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          <strong>خطأ في الاتصال بالخادم:</strong> {testError.message}
          <br />
          <small>تأكد من تشغيل الخادم على المنفذ 8000</small>
          <br />
          <small>تفاصيل الخطأ: {JSON.stringify(testError)}</small>
        </div>
      </div>
    );
  }

  if (testLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        <p className="mt-4">جاري اختبار الاتصال...</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-600">
        حدث خطأ في تحميل البيانات
        <br />
        <small>تفاصيل الخطأ: {JSON.stringify(error)}</small>
      </div>
    );
  }

  const stats = [
    {
      name: 'إجمالي المخزون',
      value: dashboardData?.inventory?.total_packets || 0,
      unit: 'كرتون',
      icon: Package,
      color: 'primary',
      change: dashboardData?.inventory?.change_percentage || '0%',
      changeType: dashboardData?.inventory?.change_type || 'neutral',
    },
    {
      name: 'المبيعات الشهرية المدفوعة',
      value: dashboardData?.sales?.monthly_amount || 0,
      unit: 'دينار عراقي',
      icon: ShoppingCart,
      color: 'success',
      change: dashboardData?.sales?.monthly_change_percentage || '0%',
      changeType: dashboardData?.sales?.monthly_change_type || 'neutral',
    },
    {
      name: 'المصروفات الشهرية',
      value: dashboardData?.expenses?.monthly_amount || 0,
      unit: 'دينار عراقي',
      icon: DollarSign,
      color: 'warning',
      change: dashboardData?.expenses?.monthly_change_percentage || '0%',
      changeType: dashboardData?.expenses?.monthly_change_type || 'neutral',
    },
    {
      name: 'الربح الشهري',
      value: dashboardData?.profit?.monthly || 0,
      unit: 'دينار عراقي',
      icon: TrendingUp,
      color: 'success',
      change: dashboardData?.profit?.monthly_change_percentage || '0%',
      changeType: dashboardData?.profit?.monthly_change_type || 'neutral',
    },
    {
      name: 'الشحنات',
      value: dashboardData?.shipments?.total_count || 0,
      unit: 'شحنة',
      icon: Truck,
      color: 'primary',
      change: dashboardData?.shipments?.shipments_change || '0',
      changeType: dashboardData?.shipments?.shipments_change_type || 'neutral',
    },
    {
      name: 'إجمالي المبيعات المدفوعة',
      value: dashboardData?.sales?.total_count || 0,
      unit: 'بيع',
      icon: Users,
      color: 'primary',
      change: dashboardData?.sales?.total_change_percentage || '0%',
      changeType: dashboardData?.sales?.total_change_type || 'neutral',
    },
  ];

  const getColorClasses = (color) => {
    const colors = {
      primary: 'border-primary-500 text-primary-600',
      success: 'border-success-500 text-success-600',
      warning: 'border-warning-500 text-warning-600',
      danger: 'border-danger-500 text-danger-600',
    };
    return colors[color] || colors.primary;
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('ar-SA').format(num);
  };

  // Quick action handlers
  const handleQuickAction = (action) => {
    switch (action) {
      case 'inventory':
        navigate('/inventory');
        break;
      case 'sales':
        navigate('/sales');
        break;
      case 'expenses':
        navigate('/expenses');
        break;
      case 'shipments':
        navigate('/shipments');
        break;
      default:
        break;
    }
  };

  return (
    <div className="space-y-6">


      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">لوحة التحكم</h1>
        <p className="text-gray-600">
          مرحباً بك في نظام إدارة مجزرة الدجاج - {format(new Date(), 'EEEE, d MMMM yyyy', { locale: ar })}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className={`stat-card stat-card-${stat.color}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatNumber(stat.value)} {stat.unit}
                  </p>
                </div>
                <div className={`p-3 rounded-full bg-gray-100 ${getColorClasses(stat.color)}`}>
                  <Icon size={24} />
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center">
                  {stat.changeType === 'positive' ? (
                    <TrendingUp className="h-4 w-4 text-success-600" />
                  ) : stat.changeType === 'negative' ? (
                    <TrendingDown className="h-4 w-4 text-danger-600" />
                  ) : (
                    <Calendar className="h-4 w-4 text-gray-600" />
                  )}
                  <span className="text-sm text-gray-500 mr-2">من الشهر الماضي</span>
                </div>
                <div className="text-right">
                  <span
                    className={`text-lg font-bold ${
                      stat.changeType === 'positive'
                        ? 'text-success-600'
                        : stat.changeType === 'negative'
                        ? 'text-danger-600'
                        : 'text-gray-600'
                    }`}
                  >
                    {stat.change}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">إجراءات سريعة</h3>
          <div className="space-y-3">
            <button 
              onClick={() => handleQuickAction('inventory')}
              className="w-full btn-primary text-sm flex items-center justify-center gap-2 hover:bg-primary-700 transition-colors"
            >
              <Plus size={16} />
              إضافة مخزون جديد
            </button>
            <button 
              onClick={() => handleQuickAction('sales')}
              className="w-full btn-success text-sm flex items-center justify-center gap-2 hover:bg-success-700 transition-colors"
            >
              <Plus size={16} />
              تسجيل بيع جديد
            </button>
            <button 
              onClick={() => handleQuickAction('expenses')}
              className="w-full btn-warning text-sm flex items-center justify-center gap-2 hover:bg-warning-700 transition-colors"
            >
              <Plus size={16} />
              إضافة مصروف
            </button>
            <button 
              onClick={() => handleQuickAction('shipments')}
              className="w-full btn-secondary text-sm flex items-center justify-center gap-2 hover:bg-secondary-700 transition-colors"
            >
              <Plus size={16} />
              إضافة شحنة
            </button>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card lg:col-span-3">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">النشاط الأخير</h3>
          <div className="space-y-4">
            {activityLoading ? (
              <div className="text-center text-gray-500 py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mx-auto mb-2"></div>
                جاري تحميل النشاط الأخير...
              </div>
            ) : activityError ? (
              <div className="text-center text-red-500 py-4">
                خطأ في تحميل النشاط الأخير
                <br />
                <small>{activityError.message}</small>
              </div>
            ) : recentActivity && recentActivity.length > 0 ? (
              recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center space-x-4 space-x-reverse">
                  <div className={`w-2 h-2 rounded-full ${
                    activity.type === 'inventory' ? 'bg-success-500' :
                    activity.type === 'sale' ? 'bg-primary-500' :
                    activity.type === 'expense' ? 'bg-warning-500' :
                    'bg-gray-500'
                  }`}></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{activity.description}</p>
                    <p className="text-xs text-gray-500">{activity.time_ago}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 py-4">
                لا توجد أنشطة حديثة
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
