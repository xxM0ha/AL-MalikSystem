import React from 'react';
import { useQueryClient } from 'react-query';
import { RefreshCw } from 'lucide-react';

const RefreshIndicator = () => {
  const queryClient = useQueryClient();
  const isFetching = queryClient.isFetching() > 0;

  if (!isFetching) return null;

  return (
    <div className="fixed top-4 right-4 z-50 bg-blue-500 text-white px-3 py-2 rounded-lg shadow-lg flex items-center gap-2">
      <RefreshCw size={16} className="animate-spin" />
      <span className="text-sm">جاري تحديث البيانات...</span>
    </div>
  );
};

export default RefreshIndicator;
