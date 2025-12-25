import { formatCurrency } from '../utils/formatters';
import wordTemplateService from './wordTemplateService';

class PrintService {
  constructor() {
    this.templates = {
      default: this.defaultTemplate,
      detailed: this.detailedTemplate,
      summary: this.summaryTemplate,
      invoice: this.invoiceTemplate
    };
  }

  // Default template - simple table format
  defaultTemplate(data) {
    const { sales, columns, includeHeader, includeFooter } = data;
    
    // Reverse sales array to show newest first
    const reversedSales = [...sales].reverse();
    
    let html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>تقرير المبيعات</title>
        <style>
          @media print {
            body { margin: 0; padding: 20px; }
            .no-print { display: none; }
          }
          body { font-family: 'Arial', sans-serif; direction: rtl; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
          th { background-color: #f2f2f2; font-weight: bold; }
          .header { text-align: center; margin-bottom: 20px; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
          .total-row { font-weight: bold; background-color: #f9f9f9; }
        </style>
      </head>
      <body>
    `;

    if (includeHeader) {
      html += `
        <div class="header">
          <h1>مذبح الدجاج</h1>
          <h2>تقرير المبيعات</h2>
          <p>تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</p>
        </div>
      `;
    }

    html += '<table>';
    html += '<thead><tr>';
    
    // Add column headers
    Object.keys(columns).forEach(key => {
      if (columns[key]) {
        const columnNames = {
          invoice_number: 'رقم الفاتورة',
          customer_name: 'اسم العميل',
          customer_phone: 'رقم الهاتف',
          sale_date: 'تاريخ البيع',
          total_amount: 'إجمالي المبلغ',
          paid_amount: 'المبلغ المدفوع',
          remaining_amount: 'المبلغ المتبقي',
          status: 'الحالة',
          payment_method: 'طريقة الدفع',
          items: 'العناصر'
        };
        html += `<th>${columnNames[key]}</th>`;
      }
    });
    html += '</tr></thead>';

    html += '<tbody>';
    let totalAmount = 0;
    let totalPaid = 0;
    let totalRemaining = 0;

    reversedSales.forEach(sale => {
      html += '<tr>';
      
      if (columns.invoice_number) {
        html += `<td>${sale.invoice_number}</td>`;
      }
      if (columns.customer_name) {
        html += `<td>${sale.customer_name}</td>`;
      }
      if (columns.customer_phone) {
        html += `<td>${sale.customer_phone || '-'}</td>`;
      }
      if (columns.sale_date) {
        html += `<td>${new Date(sale.sale_date).toLocaleDateString('ar-EG')}</td>`;
      }
      if (columns.total_amount) {
        html += `<td>${formatCurrency(sale.total_amount)}</td>`;
        totalAmount += parseFloat(sale.total_amount);
      }
      if (columns.paid_amount) {
        html += `<td>${formatCurrency(sale.paid_amount)}</td>`;
        totalPaid += parseFloat(sale.paid_amount);
      }
      if (columns.remaining_amount) {
        html += `<td>${formatCurrency(sale.remaining_amount)}</td>`;
        totalRemaining += parseFloat(sale.remaining_amount);
      }
      if (columns.status) {
        const statusMap = {
          'completed': 'مكتمل',
          'pending': 'معلق',
          'cancelled': 'ملغي',
          'refunded': 'مسترد'
        };
        html += `<td>${statusMap[sale.status] || sale.status}</td>`;
      }
      if (columns.payment_method) {
        const methodMap = {
          'cash': 'نقداً',
          'card': 'بطاقة ائتمان',
          'transfer': 'تحويل بنكي',
          'check': 'شيك'
        };
        html += `<td>${methodMap[sale.payment_method] || sale.payment_method}</td>`;
      }
      if (columns.items) {
        html += `<td>${sale.items?.length || 0} عنصر</td>`;
      }
      
      html += '</tr>';
    });

    // Add totals row
    html += '<tr class="total-row">';
    if (columns.invoice_number) html += '<td></td>';
    if (columns.customer_name) html += '<td></td>';
    if (columns.customer_phone) html += '<td></td>';
    if (columns.sale_date) html += '<td><strong>الإجمالي</strong></td>';
    if (columns.total_amount) html += `<td><strong>${formatCurrency(totalAmount)}</strong></td>`;
    if (columns.paid_amount) html += `<td><strong>${formatCurrency(totalPaid)}</strong></td>`;
    if (columns.remaining_amount) html += `<td><strong>${formatCurrency(totalRemaining)}</strong></td>`;
    if (columns.status) html += '<td></td>';
    if (columns.payment_method) html += '<td></td>';
    if (columns.items) html += `<td><strong>${sales.length}</strong></td>`;
    html += '</tr>';

    html += '</tbody></table>';

    if (includeFooter) {
      html += `
        <div class="footer">
          <p>تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}</p>
          <p>إجمالي المبيعات: ${sales.length}</p>
        </div>
      `;
    }

    html += '</body></html>';
    return html;
  }

  // Detailed template - includes item details
  detailedTemplate(data) {
    const { sales, columns, includeHeader, includeFooter } = data;
    
    // Reverse sales array to show newest first
    const reversedSales = [...sales].reverse();
    
    let html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>تقرير المبيعات المفصل</title>
        <style>
          @media print {
            body { margin: 0; padding: 20px; }
            .no-print { display: none; }
          }
          body { font-family: 'Arial', sans-serif; direction: rtl; }
          .sale-item { border: 1px solid #ddd; margin: 20px 0; padding: 15px; }
          .sale-header { background-color: #f5f5f5; padding: 10px; margin-bottom: 10px; }
          .items-table { width: 100%; border-collapse: collapse; margin: 10px 0; }
          .items-table th, .items-table td { border: 1px solid #ddd; padding: 6px; text-align: right; }
          .items-table th { background-color: #f2f2f2; }
          .header { text-align: center; margin-bottom: 20px; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
    `;

    if (includeHeader) {
      html += `
        <div class="header">
          <h1>مذبح الدجاج</h1>
          <h2>تقرير المبيعات المفصل</h2>
          <p>تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</p>
        </div>
      `;
    }

    reversedSales.forEach(sale => {
      html += '<div class="sale-item">';
      html += '<div class="sale-header">';
      html += `<h3>فاتورة: ${sale.invoice_number}</h3>`;
      html += `<p>العميل: ${sale.customer_name}</p>`;
      html += `<p>التاريخ: ${new Date(sale.sale_date).toLocaleDateString('ar-EG')}</p>`;
      html += '</div>';

      if (sale.items && sale.items.length > 0) {
        html += '<table class="items-table">';
        html += '<thead><tr>';
        html += '<th>المنتج</th><th>الكمية</th><th>سعر الوحدة</th><th>السعر الإجمالي</th>';
        html += '</tr></thead><tbody>';
        
        sale.items.forEach(item => {
          html += '<tr>';
          html += `<td>${item.product_name}</td>`;
          html += `<td>${item.quantity} ${item.unit}</td>`;
          html += `<td>${formatCurrency(item.unit_price)}</td>`;
          html += `<td>${formatCurrency(item.total_price)}</td>`;
          html += '</tr>';
        });
        
        html += '</tbody></table>';
      }

      html += `<p><strong>الإجمالي: ${formatCurrency(sale.total_amount)}</strong></p>`;
      html += `<p>المدفوع: ${formatCurrency(sale.paid_amount)}</p>`;
      html += `<p>المتبقي: ${formatCurrency(sale.remaining_amount)}</p>`;
      html += '</div>';
    });

    if (includeFooter) {
      html += `
        <div class="footer">
          <p>تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}</p>
          <p>إجمالي المبيعات: ${sales.length}</p>
        </div>
      `;
    }

    html += '</body></html>';
    return html;
  }

  // Summary template - just totals and statistics
  summaryTemplate(data) {
    const { sales, includeHeader, includeFooter } = data;
    
    const totalAmount = sales.reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);
    const totalPaid = sales.reduce((sum, sale) => sum + parseFloat(sale.paid_amount), 0);
    const totalRemaining = sales.reduce((sum, sale) => sum + parseFloat(sale.remaining_amount), 0);
    
    const statusCounts = sales.reduce((acc, sale) => {
      acc[sale.status] = (acc[sale.status] || 0) + 1;
      return acc;
    }, {});

    const paymentMethodCounts = sales.reduce((acc, sale) => {
      acc[sale.payment_method] = (acc[sale.payment_method] || 0) + 1;
      return acc;
    }, {});

    let html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>ملخص المبيعات</title>
        <style>
          @media print {
            body { margin: 0; padding: 20px; }
            .no-print { display: none; }
          }
          body { font-family: 'Arial', sans-serif; direction: rtl; }
          .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 20px 0; }
          .summary-card { border: 1px solid #ddd; padding: 15px; text-align: center; }
          .summary-card h3 { margin: 0 0 10px 0; color: #333; }
          .summary-card .value { font-size: 24px; font-weight: bold; color: #2563eb; }
          .header { text-align: center; margin-bottom: 20px; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
    `;

    if (includeHeader) {
      html += `
        <div class="header">
          <h1>مذبح الدجاج</h1>
          <h2>ملخص المبيعات</h2>
          <p>تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</p>
        </div>
      `;
    }

    html += '<div class="summary-grid">';
    html += `<div class="summary-card"><h3>إجمالي المبيعات</h3><div class="value">${formatCurrency(totalAmount)}</div></div>`;
    html += `<div class="summary-card"><h3>إجمالي المدفوع</h3><div class="value">${formatCurrency(totalPaid)}</div></div>`;
    html += `<div class="summary-card"><h3>إجمالي المتبقي</h3><div class="value">${formatCurrency(totalRemaining)}</div></div>`;
    html += `<div class="summary-card"><h3>عدد المبيعات</h3><div class="value">${sales.length}</div></div>`;
    html += '</div>';

    // Status breakdown
    html += '<h3>توزيع الحالات:</h3>';
    html += '<ul>';
    Object.entries(statusCounts).forEach(([status, count]) => {
      const statusMap = {
        'completed': 'مكتمل',
        'pending': 'معلق',
        'cancelled': 'ملغي',
        'refunded': 'مسترد'
      };
      html += `<li>${statusMap[status] || status}: ${count}</li>`;
    });
    html += '</ul>';

    // Payment method breakdown
    html += '<h3>طرق الدفع:</h3>';
    html += '<ul>';
    Object.entries(paymentMethodCounts).forEach(([method, count]) => {
      const methodMap = {
        'cash': 'نقداً',
        'card': 'بطاقة ائتمان',
        'transfer': 'تحويل بنكي',
        'check': 'شيك'
      };
      html += `<li>${methodMap[method] || method}: ${count}</li>`;
    });
    html += '</ul>';

    if (includeFooter) {
      html += `
        <div class="footer">
          <p>تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}</p>
        </div>
      `;
    }

    html += '</body></html>';
    return html;
  }

  // Invoice template - individual invoice format
  invoiceTemplate(data) {
    const { sales, includeHeader, includeFooter } = data;
    
    // Reverse sales array to show newest first
    const reversedSales = [...sales].reverse();

    let html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>فواتير المبيعات</title>
        <style>
          @media print {
            body { margin: 0; padding: 20px; }
            .no-print { display: none; }
            .invoice { page-break-after: always; }
            .invoice:last-child { page-break-after: avoid; }
          }
          body { font-family: 'Arial', sans-serif; direction: rtl; }
          .invoice { border: 2px solid #333; margin: 20px 0; padding: 20px; }
          .invoice-header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
          .invoice-details { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
          .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          .items-table th, .items-table td { border: 1px solid #ddd; padding: 8px; text-align: right; }
          .items-table th { background-color: #f2f2f2; }
          .total-section { text-align: left; margin-top: 20px; }
          .total-row { font-weight: bold; font-size: 18px; }
        </style>
      </head>
      <body>
    `;

    reversedSales.forEach(sale => {
      html += '<div class="invoice">';
      html += '<div class="invoice-header">';
      html += '<h1>مذبح الدجاج</h1>';
      html += '<h2>فاتورة</h2>';
      html += `<h3>رقم الفاتورة: ${sale.invoice_number}</h3>`;
      html += '</div>';

      html += '<div class="invoice-details">';
      html += '<div>';
      html += `<p><strong>اسم العميل:</strong> ${sale.customer_name}</p>`;
      html += `<p><strong>رقم الهاتف:</strong> ${sale.customer_phone || '-'}</p>`;
      html += `<p><strong>العنوان:</strong> ${sale.customer_address || '-'}</p>`;
      html += '</div>';
      html += '<div>';
      html += `<p><strong>تاريخ البيع:</strong> ${new Date(sale.sale_date).toLocaleDateString('ar-EG')}</p>`;
      html += `<p><strong>طريقة الدفع:</strong> ${this.getPaymentMethodText(sale.payment_method)}</p>`;
      html += `<p><strong>الحالة:</strong> ${this.getStatusText(sale.status)}</p>`;
      html += '</div>';
      html += '</div>';

      if (sale.items && sale.items.length > 0) {
        html += '<table class="items-table">';
        html += '<thead><tr>';
        html += '<th>المنتج</th><th>الكمية</th><th>سعر الوحدة</th><th>السعر الإجمالي</th>';
        html += '</tr></thead><tbody>';
        
        sale.items.forEach(item => {
          html += '<tr>';
          html += `<td>${item.product_name}</td>`;
          html += `<td>${item.quantity} ${item.unit}</td>`;
          html += `<td>${formatCurrency(item.unit_price)}</td>`;
          html += `<td>${formatCurrency(item.total_price)}</td>`;
          html += '</tr>';
        });
        
        html += '</tbody></table>';
      }

      html += '<div class="total-section">';
      html += `<p class="total-row">الإجمالي: ${formatCurrency(sale.total_amount)}</p>`;
      html += `<p>المدفوع: ${formatCurrency(sale.paid_amount)}</p>`;
      html += `<p>المتبقي: ${formatCurrency(sale.remaining_amount)}</p>`;
      html += '</div>';

      html += '</div>';
    });

    if (includeFooter) {
      html += `
        <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #666;">
          <p>تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}</p>
        </div>
      `;
    }

    html += '</body></html>';
    return html;
  }

  getStatusText(status) {
    const statusMap = {
      'completed': 'مكتمل',
      'pending': 'معلق',
      'cancelled': 'ملغي',
      'refunded': 'مسترد'
    };
    return statusMap[status] || status;
  }

  getPaymentMethodText(method) {
    const methodMap = {
      'cash': 'نقداً',
      'card': 'بطاقة ائتمان',
      'transfer': 'تحويل بنكي',
      'check': 'شيك'
    };
    return methodMap[method] || method;
  }

  // Main print method
  async print(data) {
    // Expenses path
    if (data.expenses) {
      this.printExpensesTable(data);
      return;
    }

    // Check if using custom Word template
    if (data.customWordFile) {
      try {
        await this.processCustomWordTemplate(data);
        return;
      } catch (error) {
        console.error('Error processing custom Word template:', error);
        // Fall back to regular template
      }
    }

    // Use sales templates
    const template = this.templates[data.template] || this.templates.default;
    const html = template(data);
    const printWindow = window.open('', '_blank');
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onload = () => { printWindow.print(); printWindow.close(); };
  }

  // Export to Word (creates proper Word document)
  async exportToWord(data, type = 'sales') {
    try {
      // Auto-detect by content if type not provided
      if (!type) {
        if (data && data.data) type = 'inventory';
        else if (data && data.expenses) type = 'expenses';
        else type = 'sales';
      }

      if (type === 'inventory') {
        await wordTemplateService.processInventoryTemplate(data);
      } else if (type === 'expenses' || (data && data.expenses)) {
        await wordTemplateService.processExpensesTemplate(data);
      } else {
        await wordTemplateService.processTemplate(data);
      }
    } catch (error) {
      console.error('Error exporting to Word:', error);
      throw new Error('فشل في تصدير الملف إلى Word');
    }
  }

  // Print table (for both sales and inventory)
  async printTable(data, type = 'sales') {
    try {
      if (type === 'inventory') {
        this.printInventoryTable(data);
      } else {
        this.printSalesTable(data);
      }
    } catch (error) {
      console.error('Error printing table:', error);
      throw new Error('فشل في طباعة الجدول');
    }
  }

  // Print inventory table
  printInventoryTable(data) {
    const { data: inventory, selectedColumns, includeHeader, includeFooter } = data;
    
    let html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>تقرير المخزون</title>
        <style>
          @media print {
            body { margin: 0; padding: 20px; }
            .no-print { display: none; }
          }
          body { font-family: 'Arial', sans-serif; direction: rtl; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
          th { background-color: #f2f2f2; font-weight: bold; }
          .header { text-align: center; margin-bottom: 20px; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
          .total-row { font-weight: bold; background-color: #f9f9f9; }
        </style>
      </head>
      <body>
    `;

    if (includeHeader) {
      html += `
        <div class="header">
          <h1>مذبح الدجاج</h1>
          <h2>تقرير المخزون</h2>
          <p>تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</p>
        </div>
      `;
    }

    html += '<table>';
    html += '<thead><tr>';
    
    // Add column headers
    const columnNames = {
      item_name: 'اسم الصنف',
      item_type: 'النوع',
      chicken_type: 'نوع الدجاج',
      custom_item_name: 'اسم المنتج المخصص',
      quantity: 'الكمية',
      total_pieces: 'إجمالي القطع',
      total_weight: 'إجمالي الوزن',
      unit_price: 'سعر الوحدة',
      owner_type: 'نوع المالك',
      delivery_date: 'تاريخ التسليم'
    };

    Object.keys(selectedColumns).forEach(key => {
      if (selectedColumns[key]) {
        html += `<th>${columnNames[key]}</th>`;
      }
    });
    html += '</tr></thead>';

    html += '<tbody>';
    let totalQuantity = 0;
    let totalPieces = 0;
    let totalWeight = 0;
    let totalValue = 0;

    inventory.forEach(item => {
      html += '<tr>';
      
      if (selectedColumns.item_name) {
        html += `<td>${item.item_name}</td>`;
      }
      if (selectedColumns.item_type) {
        html += `<td>${item.item_type === 'chicken' ? 'دجاج كامل' : 'منتج مخصص'}</td>`;
      }
      if (selectedColumns.chicken_type) {
        html += `<td>${item.item_type === 'chicken' ? (item.chicken_type || '-') : '-'}</td>`;
      }
      if (selectedColumns.custom_item_name) {
        html += `<td>${item.item_type === 'custom' ? (item.custom_item_name || '-') : '-'}</td>`;
      }
      if (selectedColumns.quantity) {
        html += `<td>${item.number_of_packets} كارتون</td>`;
        totalQuantity += item.number_of_packets;
      }
      if (selectedColumns.total_pieces) {
        html += `<td>${item.total_pieces} قطعة</td>`;
        totalPieces += item.total_pieces;
      }
      if (selectedColumns.total_weight) {
        html += `<td>${item.total_weight ? `${item.total_weight} كجم` : '-'}</td>`;
        if (item.total_weight) totalWeight += parseFloat(item.total_weight);
      }
      if (selectedColumns.unit_price) {
        html += `<td>${formatCurrency(item.unit_price)}</td>`;
        totalValue += parseFloat(item.unit_price) * item.number_of_packets;
      }
      if (selectedColumns.owner_type) {
        html += `<td>${item.owner_type}</td>`;
      }
      if (selectedColumns.delivery_date) {
        html += `<td>${new Date(item.delivery_date).toLocaleDateString('ar-EG')}</td>`;
      }
      
      html += '</tr>';
    });

    // Add totals row
    html += '<tr class="total-row">';
    Object.keys(selectedColumns).forEach(key => {
      if (selectedColumns[key]) {
        if (key === 'quantity') {
          html += `<td>إجمالي: ${totalQuantity} كارتون</td>`;
        } else if (key === 'total_pieces') {
          html += `<td>إجمالي: ${totalPieces} قطعة</td>`;
        } else if (key === 'total_weight') {
          html += `<td>إجمالي: ${totalWeight.toFixed(2)} كجم</td>`;
        } else if (key === 'unit_price') {
          html += `<td>إجمالي: ${formatCurrency(totalValue)}</td>`;
        } else {
          html += '<td></td>';
        }
      }
    });
    html += '</tr>';

    html += '</tbody></table>';

    if (includeFooter) {
      html += `
        <div class="footer">
          <p>تم إنشاء هذا التقرير في ${new Date().toLocaleString('ar-EG')}</p>
          <p>عدد العناصر: ${inventory.length}</p>
        </div>
      `;
    }

    html += '</body></html>';

    // Create print window
    const printWindow = window.open('', '_blank');
    printWindow.document.write(html);
    printWindow.document.close();
    
    // Wait for content to load then print
    printWindow.onload = () => {
      printWindow.print();
      printWindow.close();
    };
  }

  // Print sales table (existing method)
  printSalesTable(data) {
    const { sales, columns, includeHeader, includeFooter } = data;
    
    // Reverse sales array to show newest first
    const reversedSales = [...sales].reverse();
    
    let html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>تقرير المبيعات</title>
        <style>
          @media print {
            body { margin: 0; padding: 20px; }
            .no-print { display: none; }
          }
          body { font-family: 'Arial', sans-serif; direction: rtl; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
          th { background-color: #f2f2f2; font-weight: bold; }
          .header { text-align: center; margin-bottom: 20px; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
          .total-row { font-weight: bold; background-color: #f9f9f9; }
        </style>
      </head>
      <body>
    `;

    if (includeHeader) {
      html += `
        <div class="header">
          <h1>مذبح الدجاج</h1>
          <h2>تقرير المبيعات</h2>
          <p>تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</p>
        </div>
      `;
    }

    html += '<table>';
    html += '<thead><tr>';
    
    // Add column headers
    Object.keys(columns).forEach(key => {
      if (columns[key]) {
        const columnNames = {
          invoice_number: 'رقم الفاتورة',
          customer_name: 'اسم العميل',
          customer_phone: 'رقم الهاتف',
          sale_date: 'تاريخ البيع',
          total_amount: 'إجمالي المبلغ',
          paid_amount: 'المبلغ المدفوع',
          remaining_amount: 'المبلغ المتبقي',
          status: 'الحالة',
          payment_method: 'طريقة الدفع',
          items: 'العناصر'
        };
        html += `<th>${columnNames[key]}</th>`;
      }
    });
    html += '</tr></thead>';

    html += '<tbody>';
    let totalAmount = 0;
    let totalPaid = 0;
    let totalRemaining = 0;

    reversedSales.forEach(sale => {
      html += '<tr>';
      
      if (columns.invoice_number) {
        html += `<td>${sale.invoice_number}</td>`;
      }
      if (columns.customer_name) {
        html += `<td>${sale.customer_name}</td>`;
      }
      if (columns.customer_phone) {
        html += `<td>${sale.customer_phone || '-'}</td>`;
      }
      if (columns.sale_date) {
        html += `<td>${new Date(sale.sale_date).toLocaleDateString('ar-EG')}</td>`;
      }
      if (columns.total_amount) {
        html += `<td>${formatCurrency(sale.total_amount)}</td>`;
        totalAmount += parseFloat(sale.total_amount);
      }
      if (columns.paid_amount) {
        html += `<td>${formatCurrency(sale.paid_amount)}</td>`;
        totalPaid += parseFloat(sale.paid_amount);
      }
      if (columns.remaining_amount) {
        html += `<td>${formatCurrency(sale.remaining_amount)}</td>`;
        totalRemaining += parseFloat(sale.remaining_amount);
      }
      if (columns.status) {
        html += `<td>${sale.status}</td>`;
      }
      if (columns.payment_method) {
        html += `<td>${sale.payment_method}</td>`;
      }
      if (columns.items) {
        const itemsText = sale.items?.map(item => 
          `${item.product_name} - ${item.quantity} ${item.unit}`
        ).join(', ') || '-';
        html += `<td>${itemsText}</td>`;
      }
      
      html += '</tr>';
    });

    // Add totals row
    html += '<tr class="total-row">';
    Object.keys(columns).forEach(key => {
      if (columns[key]) {
        if (key === 'total_amount') {
          html += `<td>إجمالي: ${formatCurrency(totalAmount)}</td>`;
        } else if (key === 'paid_amount') {
          html += `<td>إجمالي: ${formatCurrency(totalPaid)}</td>`;
        } else if (key === 'remaining_amount') {
          html += `<td>إجمالي: ${formatCurrency(totalRemaining)}</td>`;
        } else {
          html += '<td></td>';
        }
      }
    });
    html += '</tr>';

    html += '</tbody></table>';

    if (includeFooter) {
      html += `
        <div class="footer">
          <p>تم إنشاء هذا التقرير في ${new Date().toLocaleString('ar-EG')}</p>
          <p>عدد المبيعات: ${reversedSales.length}</p>
        </div>
      `;
    }

    html += '</body></html>';

    // Create print window
    const printWindow = window.open('', '_blank');
    printWindow.document.write(html);
    printWindow.document.close();
    
    // Wait for content to load then print
    printWindow.onload = () => {
      printWindow.print();
      printWindow.close();
    };
  }

  // Print expenses table
  printExpensesTable(data) {
    const { expenses, columns, includeHeader, includeFooter } = data;
    const rows = Array.isArray(expenses) ? expenses : [];

    let html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>تقرير المصروفات</title>
        <style>
          @media print { body { margin: 0; padding: 20px; } .no-print { display: none; } }
          body { font-family: 'Arial', sans-serif; direction: rtl; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
          th { background-color: #f2f2f2; font-weight: bold; }
          .header { text-align: center; margin-bottom: 20px; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
          .total-row { font-weight: bold; background-color: #f9f9f9; }
        </style>
      </head>
      <body>
    `;

    if (includeHeader) {
      html += `
        <div class="header">
          <h1>مذبح الدجاج</h1>
          <h2>تقرير المصروفات</h2>
          <p>تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</p>
        </div>
      `;
    }

    html += '<table>';
    html += '<thead><tr>';
    const columnNames = {
      invoice_number: 'رقم الفاتورة',
      expense_date: 'تاريخ المصروف',
      category_name: 'الفئة',
      description: 'الوصف',
      amount: 'المبلغ',
      receipt_number: 'رقم الإيصال',
      remarks: 'ملاحظات'
    };
    Object.keys(columns).forEach(key => {
      if (columns[key]) html += `<th>${columnNames[key] || key}</th>`;
    });
    html += '</tr></thead>';

    html += '<tbody>';
    let totalAmount = 0;
    rows.forEach((row, idx) => {
      html += '<tr>';
      Object.keys(columns).forEach(key => {
        if (!columns[key]) return;
        if (key === 'invoice_number') {
          const autoNumber = (idx + 1);
          html += `<td>${autoNumber}</td>`;
        } else if (key === 'amount') {
          html += `<td>${formatCurrency(row.amount)}</td>`;
          totalAmount += parseFloat(row.amount || 0);
        } else if (key === 'expense_date') {
          html += `<td>${row.expense_date ? new Date(row.expense_date).toLocaleDateString('ar-EG') : '-'}</td>`;
        } else {
          const value = row[key];
          html += `<td>${(value ?? '-')}</td>`;
        }
      });
      html += '</tr>';
    });

    // totals row
    html += '<tr class="total-row">';
    Object.keys(columns).forEach(key => {
      if (!columns[key]) return;
      if (key === 'expense_date') {
        html += '<td><strong>الإجمالي</strong></td>';
      } else if (key === 'amount') {
        html += `<td><strong>${formatCurrency(totalAmount)}</strong></td>`;
      } else {
        html += '<td></td>';
      }
    });
    html += '</tr>';

    html += '</tbody></table>';

    if (includeFooter) {
      html += `
        <div class="footer">
          <p>تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}</p>
          <p>عدد المصروفات: ${rows.length}</p>
        </div>
      `;
    }

    html += '</body></html>';

    const printWindow = window.open('', '_blank');
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onload = () => { printWindow.print(); printWindow.close(); };
  }

  // Process custom Word template
  async processCustomWordTemplate(data) {
    const { customWordFile } = data;

    if (!customWordFile) {
      throw new Error('No Word template file provided');
    }

    try {
      // Route to expenses-specific handler when expenses data is present
      if (data && data.expenses) {
        await wordTemplateService.processExpensesTemplate(data);
        return true;
      }

      // Fallback to existing sales template flow
      await wordTemplateService.processTemplateWithFile(customWordFile, data);
      return true;
    } catch (error) {
      console.error('Error processing Word template:', error);
      throw new Error('فشل في معالجة ملف Word المخصص');
    }
  }

  // Read file as ArrayBuffer
  readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  }

  // Create Word-compatible HTML from custom template
  createWordCompatibleHTML(data) {
    const { sales, columns, includeHeader, includeFooter } = data;
    
    let html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>بيانات المبيعات</title>
        <style>
          body { 
            font-family: 'Arial', 'Tahoma', sans-serif; 
            direction: rtl; 
            margin: 20px; 
            font-size: 12px;
            line-height: 1.4;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 10px 0; 
            page-break-inside: auto;
          }
          tr { 
            page-break-inside: avoid; 
            page-break-after: auto; 
          }
          th, td { 
            border: 1px solid #000; 
            padding: 8px; 
            text-align: right; 
            vertical-align: middle;
            word-wrap: break-word;
          }
          th { 
            background-color: #f0f0f0; 
            font-weight: bold; 
            font-size: 11px;
          }
          td {
            font-size: 11px;
          }
          .total-row { 
            font-weight: bold; 
            background-color: #e6e6e6; 
          }
          @media print {
            body { margin: 0; }
            table { page-break-inside: auto; }
            tr { page-break-inside: avoid; page-break-after: auto; }
          }
        </style>
      </head>
      <body>
    `;

    // Only add header if specifically requested
    if (includeHeader) {
      html += `
        <div style="text-align: center; margin-bottom: 15px; border-bottom: 2px solid #000; padding-bottom: 10px;">
          <h2 style="margin: 0; font-size: 16px;">مذبح الدجاج</h2>
          <p style="margin: 5px 0; font-size: 12px;">بيانات المبيعات</p>
          <p style="margin: 5px 0; font-size: 10px;">تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</p>
        </div>
      `;
    }

    // Create the table with only selected columns
    html += '<table>';
    html += '<thead><tr>';
    
    // Add column headers
    Object.keys(columns).forEach(key => {
      if (columns[key]) {
        const columnNames = {
          invoice_number: 'رقم الفاتورة',
          customer_name: 'اسم العميل',
          customer_phone: 'رقم الهاتف',
          sale_date: 'تاريخ البيع',
          total_amount: 'إجمالي المبلغ',
          paid_amount: 'المبلغ المدفوع',
          remaining_amount: 'المبلغ المتبقي',
          status: 'الحالة',
          payment_method: 'طريقة الدفع',
          items: 'العناصر'
        };
        html += `<th>${columnNames[key]}</th>`;
      }
    });
    html += '</tr></thead>';

    html += '<tbody>';
    let totalAmount = 0;
    let totalPaid = 0;
    let totalRemaining = 0;

    // Reverse sales array to show newest first
    const reversedSales = [...sales].reverse();

    reversedSales.forEach(sale => {
      html += '<tr>';
      
      if (columns.invoice_number) {
        html += `<td>${sale.invoice_number || '-'}</td>`;
      }
      if (columns.customer_name) {
        html += `<td>${sale.customer_name || '-'}</td>`;
      }
      if (columns.customer_phone) {
        html += `<td>${sale.customer_phone || '-'}</td>`;
      }
      if (columns.sale_date) {
        html += `<td>${new Date(sale.sale_date).toLocaleDateString('ar-EG')}</td>`;
      }
      if (columns.total_amount) {
        html += `<td>${formatCurrency(sale.total_amount)}</td>`;
        totalAmount += parseFloat(sale.total_amount || 0);
      }
      if (columns.paid_amount) {
        html += `<td>${formatCurrency(sale.paid_amount)}</td>`;
        totalPaid += parseFloat(sale.paid_amount || 0);
      }
      if (columns.remaining_amount) {
        html += `<td>${formatCurrency(sale.remaining_amount)}</td>`;
        totalRemaining += parseFloat(sale.remaining_amount || 0);
      }
      if (columns.status) {
        const statusMap = {
          'completed': 'مكتمل',
          'pending': 'معلق',
          'cancelled': 'ملغي',
          'refunded': 'مسترد'
        };
        html += `<td>${statusMap[sale.status] || sale.status || '-'}</td>`;
      }
      if (columns.payment_method) {
        const methodMap = {
          'cash': 'نقداً',
          'card': 'بطاقة ائتمان',
          'transfer': 'تحويل بنكي',
          'check': 'شيك'
        };
        html += `<td>${methodMap[sale.payment_method] || sale.payment_method || '-'}</td>`;
      }
      if (columns.items) {
        html += `<td>${sale.items?.length || 0} عنصر</td>`;
      }
      
      html += '</tr>';
    });

    // Add totals row only if there are sales
    if (sales.length > 0) {
      html += '<tr class="total-row">';
      if (columns.invoice_number) html += '<td></td>';
      if (columns.customer_name) html += '<td></td>';
      if (columns.customer_phone) html += '<td></td>';
      if (columns.sale_date) html += '<td><strong>الإجمالي</strong></td>';
      if (columns.total_amount) html += `<td><strong>${formatCurrency(totalAmount)}</strong></td>`;
      if (columns.paid_amount) html += `<td><strong>${formatCurrency(totalPaid)}</strong></td>`;
      if (columns.remaining_amount) html += `<td><strong>${formatCurrency(totalRemaining)}</strong></td>`;
      if (columns.status) html += '<td></td>';
      if (columns.payment_method) html += '<td></td>';
      if (columns.items) html += `<td><strong>${sales.length}</strong></td>`;
      html += '</tr>';
    }

    html += '</tbody></table>';

    // Only add footer if specifically requested
    if (includeFooter) {
      html += `
        <div style="text-align: center; margin-top: 15px; border-top: 1px solid #000; padding-top: 10px; font-size: 10px;">
          <p style="margin: 5px 0;">تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}</p>
          <p style="margin: 5px 0;">إجمالي المبيعات: ${sales.length}</p>
        </div>
      `;
    }

    html += '</body></html>';
    return html;
  }
}

export default new PrintService();
