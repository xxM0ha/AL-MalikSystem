import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import RefreshIndicator from './components/RefreshIndicator';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Expenses from './pages/Expenses';
import Shipments from './pages/Shipments';
import Reports from './pages/Reports';
import Profile from './pages/Profile';
import FinancialFund from './pages/FinancialFund';


function App() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  // Show loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  // If user is not authenticated, show login
  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  // If authenticated, show the main app
  return (
    <>
      <RefreshIndicator />
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/shipments" element={<Shipments />} />
          <Route path="/financial-fund" element={<FinancialFund />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/profile" element={<Profile />} />
  
          <Route path="/login" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Layout>
    </>
  );
}

export default App;
