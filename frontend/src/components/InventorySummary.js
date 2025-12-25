import React from 'react';

const InventorySummary = ({ data }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="text-sm text-gray-600">إجمالي المخزون</h3>
        <p className="text-2xl font-bold text-primary">
          {data?.total_items || 0} قطعة
        </p>
      </div>
      <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="text-sm text-gray-600">إجمالي الوزن</h3>
        <p className="text-2xl font-bold text-success">
          {data?.total_weight || 0} كجم
        </p>
      </div>
      <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="text-sm text-gray-600">القيمة الإجمالية</h3>
        <p className="text-2xl font-bold text-warning">
          {data?.total_value?.toLocaleString() || 0} دينار عراقي
        </p>
      </div>
      <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="text-sm text-gray-600">عدد الأصناف</h3>
        <p className="text-2xl font-bold text-info">
          {data?.categories_count || 0}
        </p>
      </div>
    </div>
  );
};

export default InventorySummary;
