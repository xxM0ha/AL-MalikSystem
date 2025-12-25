import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh/`, {
            refresh: refreshToken,
          });
          
          const { access } = response.data;
          localStorage.setItem('access_token', access);
          
          originalRequest.headers.Authorization = `Bearer ${access}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login/', credentials),
  register: (userData) => api.post('/auth/register/', userData),
  refresh: (refreshToken) => api.post('/auth/refresh/', { refresh: refreshToken }),
  profile: () => api.get('/auth/profile/'),
  updateProfile: (profileData) => api.put('/auth/profile/', profileData),
};

// Inventory API
export const inventoryAPI = {
  getItems: (params) => api.get('/inventory/items/', { params }),
  getItem: (id) => api.get(`/inventory/items/${id}/`),
  createItem: (data) => api.post('/inventory/items/', data),
  updateItem: (id, data) => api.put(`/inventory/items/${id}/`, data),
  deleteItem: (id) => api.delete(`/inventory/items/${id}/`),
  summary: (params) => api.get('/inventory/items/summary/', { params }),
  getItemsForSales: (params) => api.get('/inventory/items/for_sales/', { params }),
  getCustomItems: () => api.get('/inventory/custom-items/'),
  createCustomItem: (data) => api.post('/inventory/custom-items/', data),
  deleteCustomItem: (id) => api.delete(`/inventory/custom-items/${id}/`),
};

// Sales API
export const salesAPI = {
  getSales: (params) => api.get('/sales/sales/', { params }),
  getSale: (id) => api.get(`/sales/sales/${id}/`),
  createSale: (data) => api.post('/sales/sales/', data),
  updateSale: (id, data) => api.put(`/sales/sales/${id}/`, data),
  deleteSale: (id) => api.delete(`/sales/sales/${id}/`),
  summary: (params) => api.get('/sales/sales/summary/', { params }),
  checkInventory: (data) => api.post('/sales/sales/check_inventory/', data),
};

// Expenses API
export const expensesAPI = {
  getExpenses: (params) => api.get('/expenses/expenses/', { params }),
  getExpense: (id) => api.get(`/expenses/expenses/${id}/`),
  createExpense: (data) => {
    console.log('🔍 API createExpense called with data:', data);
    return api.post('/expenses/expenses/', data);
  },
  updateExpense: (id, data) => api.put(`/expenses/expenses/${id}/`, data),
  deleteExpense: (id) => api.delete(`/expenses/expenses/${id}/`),
  summary: (params) => api.get('/expenses/expenses/summary/', { params }),
  monthlyExpenses: (params) => api.get('/expenses/expenses/monthly_expenses/', { params }),
  // Category management
  getCategories: (params) => api.get('/expenses/categories/', { params }),
  getCategory: (id) => api.get(`/expenses/categories/${id}/`),
  createCategory: (data) => api.post('/expenses/categories/', data),
  updateCategory: (id, data) => api.put(`/expenses/categories/${id}/`, data),
  deleteCategory: (id) => api.delete(`/expenses/categories/${id}/`),
  getActiveCategories: (params) => api.get('/expenses/categories/active/', { params }),
};

// Shipments API
export const shipmentsAPI = {
  getShipments: (params) => api.get('/shipments/shipments/', { params }),
  getShipment: (id) => api.get(`/shipments/shipments/${id}/`),
  createShipment: (data) => api.post('/shipments/shipments/', data),
  updateShipment: (id, data) => api.put(`/shipments/shipments/${id}/`, data),
  deleteShipment: (id) => api.delete(`/shipments/shipments/${id}/`),
  summary: (params) => api.get('/shipments/shipments/summary/', { params }),
};

// Financial Fund API
export const financialFundAPI = {
  getTransactions: () => api.get('/financial-fund/transactions/'),
  getTransaction: (id) => api.get(`/financial-fund/transactions/${id}/`),
  createTransaction: (data) => api.post('/financial-fund/transactions/', data),
  updateTransaction: (id, data) => api.put(`/financial-fund/transactions/${id}/`, data),
  deleteTransaction: (id) => api.delete(`/financial-fund/transactions/${id}/`),
  summary: () => api.get('/financial-fund/transactions/summary/'),
};

// Reports API
export const reportsAPI = {
  dashboard: () => api.get('/reports/dashboard/'),
  recentActivity: () => api.get('/reports/recent-activity/'),
  testConnection: () => api.get('/reports/test/'),
  getSalesReport: (dateRange) => api.get('/reports/sales/', { 
    params: { 
      from_date: dateRange.startDate, 
      to_date: dateRange.endDate 
    } 
  }),
  getPurchasesReport: (dateRange) => api.get('/reports/purchases/', { 
    params: { 
      from_date: dateRange.startDate, 
      to_date: dateRange.endDate 
    } 
  }),
  getExpensesReport: (dateRange) => api.get('/reports/expenses/', { 
    params: { 
      from_date: dateRange.startDate, 
      to_date: dateRange.endDate 
    } 
  }),
  getInventoryReport: (dateRange) => api.get('/reports/inventory/', { 
    params: { 
      from_date: dateRange.startDate, 
      to_date: dateRange.endDate 
    } 
  }),
  getFinancialSummary: (dateRange) => api.get('/reports/financial-summary/', { 
    params: { 
      from_date: dateRange.startDate, 
      to_date: dateRange.endDate 
    } 
  }),
  getProfitLossReport: (dateRange) => {
    console.log('🔍 API getProfitLossReport called with dateRange:', dateRange);
    return api.get('/reports/profit-loss/', { 
      params: { 
        from_date: dateRange.startDate, 
        to_date: dateRange.endDate 
      } 
    });
  },
};

export default api;
