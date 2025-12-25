import React from 'react';
import { Edit, Trash2, Eye } from 'lucide-react';

const InventoryTable = ({ data, onEdit, onDelete }) => {
  // Check if data is an array and has items
  if (!data || !Array.isArray(data) || data.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-6 text-center text-gray-500">
          لا توجد بيانات مخزون
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold">جدول المخزون</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-right">نوع المنتج</th>
              <th className="px-4 py-3 text-right">اسم المنتج</th>
              <th className="px-4 py-3 text-right">نوع المالك</th>
              <th className="px-4 py-3 text-right">عدد الكراتين</th>
              <th className="px-4 py-3 text-right">الوزن/القطعة</th>
              <th className="px-4 py-3 text-right">الوزن الإجمالي</th>
              <th className="px-4 py-3 text-right">السعر/كجم</th>
              <th className="px-4 py-3 text-right">القيمة الإجمالية</th>
              <th className="px-4 py-3 text-right">التاريخ</th>
              <th className="px-4 py-3 text-right">الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    item.item_type === 'chicken' 
                      ? 'bg-blue-100 text-blue-800' 
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {item.item_type === 'chicken' ? 'دجاج كامل' : 'منتج مخصص'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium">{item.display_name}</p>
                    {item.item_type === 'custom' && item.pieces_per_packet && (
                      <p className="text-sm text-gray-500">{item.pieces_per_packet} قطعة/كرتون</p>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    item.owner_type === 'الملك' 
                      ? 'bg-purple-100 text-purple-800' 
                      : 'bg-orange-100 text-orange-800'
                  }`}>
                    {item.owner_type}
                  </span>
                </td>
                <td className="px-4 py-3 font-semibold">
                  {item.number_of_packets?.toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  {item.item_type === 'chicken' 
                    ? (item.chicken_type === 'custom' ? `${item.custom_weight} كجم` : item.chicken_type)
                    : `${item.piece_weight} كجم`
                  }
                </td>
                <td className="px-4 py-3">
                  {item.total_weight?.toFixed(2)} كجم
                </td>
                <td className="px-4 py-3">
                  {item.unit_price?.toLocaleString()} د.ع
                </td>
                <td className="px-4 py-3 font-semibold text-primary">
                  {(item.total_weight * item.unit_price)?.toLocaleString()} د.ع
                </td>
                <td className="px-4 py-3">
                  {new Date(item.created_date).toLocaleDateString('ar-SA')}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => onEdit(item)}
                      className="text-blue-600 hover:text-blue-800 p-1"
                      title="تعديل"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => onDelete(item.id)}
                      className="text-red-600 hover:text-red-800 p-1"
                      title="حذف"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default InventoryTable;
