import { Document, Packer, Paragraph, Table, TableRow, TableCell, WidthType, AlignmentType, HeadingLevel, TextRun, Header, ImageRun } from 'docx';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { formatCurrency } from '../utils/formatters';

class WordTemplateService {
  constructor() {
    this.templatePath = "C:\\Users\\Win11\\Desktop\\Al-Nibras-Template.docx";
  }

  // Create table from sales data
  createSalesTable(data) {
    const { sales, columns, columnOrder } = data;
    const salesArray = Array.isArray(sales)
      ? sales
      : (sales && Array.isArray(sales.items) ? sales.items : []);

    // Create table headers - use column order if provided, otherwise reverse the order
    const headerCells = [];
    let columnKeys;
    if (columnOrder && columnOrder.length > 0) {
      // Use the provided column order, but only include selected columns
      columnKeys = columnOrder.filter(key => columns[key]).reverse(); // Reverse for RTL
    } else {
      // Fallback to original behavior
      columnKeys = Object.keys(columns).reverse(); // Reverse the column order
    }
    
    columnKeys.forEach(key => {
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
          productType: 'نوع المنتج',
          quantity: 'الكمية'
        };
        headerCells.push(
          new TableCell({
            children: [
              new Paragraph({
                text: columnNames[key],
                alignment: AlignmentType.RIGHT,
              })
            ],
            width: {
              size: 100,
              type: WidthType.DXA,
            },
          })
        );
      }
    });

    const headerRow = new TableRow({
      children: headerCells,
      tableHeader: true,
    });

    // Create data rows - reverse the sales array to show newest first
    const dataRows = [];
    let totalAmount = 0;
    let totalPaid = 0;
    let totalRemaining = 0;

    // Reverse the sales array to show newest sales first
    const reversedSales = [...salesArray].reverse();

    reversedSales.forEach(sale => {
      const cells = [];
      
      // Use the same reversed column order for data cells
      columnKeys.forEach(key => {
        if (columns[key]) {
          if (key === 'invoice_number') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: sale.invoice_number || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'customer_name') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: sale.customer_name || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'customer_phone') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: sale.customer_phone || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'sale_date') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: new Date(sale.sale_date).toLocaleDateString('ar-EG'),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'total_amount') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(sale.total_amount),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalAmount += parseFloat(sale.total_amount || 0);
          } else if (key === 'paid_amount') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(sale.paid_amount),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalPaid += parseFloat(sale.paid_amount || 0);
          } else if (key === 'remaining_amount') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(sale.remaining_amount),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalRemaining += parseFloat(sale.remaining_amount || 0);
          } else if (key === 'status') {
            const statusMap = {
              'completed': 'مكتمل',
              'pending': 'معلق',
              'cancelled': 'ملغي',
              'refunded': 'مسترد'
            };
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: statusMap[sale.status] || sale.status || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'payment_method') {
            const methodMap = {
              'cash': 'نقداً',
              'card': 'بطاقة ائتمان',
              'transfer': 'تحويل بنكي',
              'check': 'شيك'
            };
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: methodMap[sale.payment_method] || sale.payment_method || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'productType') {
            // Show product names only
            let productNames = '';
            if (sale.items && sale.items.length > 0) {
              productNames = sale.items.map(item => item.product_name).join('\n');
            } else {
              productNames = 'لا توجد منتجات';
            }
            
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: productNames,
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'quantity') {
            // Show quantities only
            let quantities = '';
            if (sale.items && sale.items.length > 0) {
              quantities = sale.items.map(item => `${item.quantity} ${item.unit}`).join('\n');
            } else {
              quantities = '-';
            }
            
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: quantities,
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          }
        }
      });

      dataRows.push(
        new TableRow({
          children: cells,
        })
      );
    });

    // Add totals row if there are sales
    if (salesArray.length > 0) {
      const totalCells = [];
      
      // Use the same reversed column order for totals
      columnKeys.forEach(key => {
        if (columns[key]) {
          if (key === 'sale_date') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: "الإجمالي",
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'total_amount') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(totalAmount),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'paid_amount') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(totalPaid),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'remaining_amount') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(totalRemaining),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'productType') {
            // Calculate total number of items across all sales
            const totalItems = salesArray.reduce((total, sale) => {
              return total + (sale.items?.length || 0);
            }, 0);
            
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: `إجمالي المنتجات: ${totalItems}`,
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'quantity') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: "",
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else {
            totalCells.push(new TableCell({ children: [new Paragraph({ text: "" })] }));
          }
        }
      });

      dataRows.push(
        new TableRow({
          children: totalCells,
        })
      );
    }

    // Create the table
    return new Table({
      width: {
        size: 100,
        type: WidthType.PERCENTAGE,
      },
      alignment: AlignmentType.RIGHT,
      rows: [headerRow, ...dataRows],
    });
  }

  // Create a Word document that mimics your template structure
  async createTemplateStyleDocument(data) {
    const { sales, columns, includeHeader, includeFooter } = data;
    const salesArray = Array.isArray(sales)
      ? sales
      : (sales && Array.isArray(sales.items) ? sales.items : []);

    const children = [];

    // Add your template-style header
    children.push(
      new Paragraph({
        text: "مذبح الدجاج - النبراس",
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        text: "تقرير المبيعات",
        heading: HeadingLevel.HEADING_2,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        text: `تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}`,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({ text: "" }) // Empty line
    );

    // Add the sales table
    const salesTable = this.createSalesTable(data);
    children.push(salesTable);

    // Add footer
    children.push(
      new Paragraph({ text: "" }), // Empty line
      new Paragraph({
        text: `تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}`,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        text: `إجمالي المبيعات: ${salesArray.length}`,
        alignment: AlignmentType.CENTER,
      })
    );

    // Create the document with your template styling
    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              margin: {
                top: 1440, // 1 inch
                right: 1440,
                bottom: 1440,
                left: 1440,
              },
            },
          },
          children: children,
        },
      ],
    });

    return doc;
  }

  // Process template with custom Word file (simplified approach)
  async processTemplateWithFile(templateFile, data) {
    try {
      console.log('Processing Word template with file:', templateFile.name);
      
      // Instead of trying to read the existing file, create a new document
      // that mimics your template structure
      console.log('Creating template-style document...');
      const doc = await this.createTemplateStyleDocument(data);
      
      // Generate the document using browser-compatible method
      console.log('Generating document buffer...');
      const blob = await Packer.toBlob(doc);
      console.log('Document blob generated, size:', blob.size);
      
      // Create download link
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `sales-report-${new Date().toISOString().split('T')[0]}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      console.log('Word document downloaded successfully');
      return true;
    } catch (error) {
      console.error('Error processing Word template with file:', error);
      console.error('Error details:', error.message, error.stack);
      
      // Try fallback to regular template
      try {
        console.log('Attempting fallback to regular template...');
        return await this.processTemplate(data);
      } catch (fallbackError) {
        console.error('Fallback also failed:', fallbackError);
        throw new Error('فشل في معالجة قالب Word مع الملف المخصص');
      }
    }
  }

  // Create a Word document with sales data (fallback method)
  async createSalesDocument(data) {
    const { sales, columns, includeHeader, includeFooter } = data;
    const salesArray = Array.isArray(sales)
      ? sales
      : (sales && Array.isArray(sales.items) ? sales.items : []);

    const children = [];

    // Add header if requested
    if (includeHeader) {
      children.push(
        new Paragraph({
          text: "مذبح الدجاج",
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          text: "تقرير المبيعات",
          heading: HeadingLevel.HEADING_2,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          text: `تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}`,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({ text: "" }) // Empty line
      );
    }

    // Add the sales table
    const salesTable = this.createSalesTable(data);
    children.push(salesTable);

    // Add footer if requested
    if (includeFooter) {
      children.push(
        new Paragraph({ text: "" }), // Empty line
        new Paragraph({
          text: `تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}`,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          text: `إجمالي المبيعات: ${salesArray.length}`,
          alignment: AlignmentType.CENTER,
        })
      );
    }

    // Create the document
    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              margin: {
                top: 1440, // 1 inch
                right: 1440,
                bottom: 1440,
                left: 1440,
              },
            },
          },
          children: children,
        },
      ],
    });

    return doc;
  }

  // Process the template and merge data (original method)
  async processTemplate(data) {
    try {
      const doc = await this.createTemplateStyleDocument(data);
      
      // Generate the document using browser-compatible method
      const blob = await Packer.toBlob(doc);
      
      // Create download link
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `sales-report-${new Date().toISOString().split('T')[0]}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      return true;
    } catch (error) {
      console.error('Error processing Word template:', error);
      throw new Error('فشل في معالجة قالب Word');
    }
  }

  // Process inventory template
  async processInventoryTemplate(data) {
    try {
      const doc = await this.createInventoryDocument(data);
      
      // Generate the document using browser-compatible method
      const blob = await Packer.toBlob(doc);
      
      // Create download link
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `inventory-report-${new Date().toISOString().split('T')[0]}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      return true;
    } catch (error) {
      console.error('Error processing inventory Word template:', error);
      throw new Error('فشل في معالجة قالب Word للمخزون');
    }
  }

  // Process expenses template
  async processExpensesTemplate(data) {
    try {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:580',message:'processExpensesTemplate entry',data:{hasCustomWordFile:!!data.customWordFile,expensesLength:Array.isArray(data.expenses)?data.expenses.length:'not array'},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      // If a custom Word template file is provided, render into that template using Docxtemplater
      if (data.customWordFile) {
        const arrayBuffer = await data.customWordFile.arrayBuffer();
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:584',message:'Template file loaded',data:{arrayBufferSize:arrayBuffer.byteLength,fileName:data.customWordFile.name},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
        // #endregion
        const zip = new PizZip(arrayBuffer);
        const doc = new Docxtemplater(zip, { 
          paragraphLoop: true, 
          linebreaks: true,
          delimiters: {
            start: '{{',
            end: '}}'
          }
        });

        // Prepare data with auto invoice numbers
        const items = Array.isArray(data.expenses) ? data.expenses : [];
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:590',message:'Items array prepared',data:{itemsLength:items.length,firstItem:items[0]||null},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
        // #endregion
        const rows = items.map((row, idx) => ({
          invoice_number: String(idx + 1),
          expense_date: row.expense_date ? new Date(row.expense_date).toLocaleDateString('ar-EG') : '-',
          category_name: row.category_name || row.category || '-',
          description: row.description || '-',
          amount: row.amount ?? 0,
          amount_text: row.amount != null ? String(row.amount) : '0',
          receipt_number: row.receipt_number || '-',
          remarks: row.remarks || '-',
          created_by_name: row.created_by_name || '-',
          created_date: row.created_date ? new Date(row.created_date).toLocaleDateString('ar-EG') : '-',
        }));
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:601',message:'Rows array mapped',data:{rowsLength:rows.length,firstRow:rows[0]||null},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
        // #endregion

        const totalAmount = items.reduce((s, r) => s + parseFloat(r.amount || 0), 0);

        // Expected placeholders in the template:
        // {{title}}, {{report_date}}, {{total_amount}}, and a table row loop like:
        // {#rows}}{{invoice_number}}{{expense_date}}{{category_name}}{{description}}{{amount}}{{receipt_number}}{{remarks}}{{/rows}
        // Note: For table row loops, each field should be in a separate table cell
        const templateData = {
          title: 'تقرير المصروفات',
          report_date: new Date().toLocaleDateString('ar-EG'),
          total_amount: totalAmount,
          total_amount_formatted: formatCurrency(totalAmount),
          rows,
        };
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:608',message:'Data prepared for setData',data:{title:templateData.title,report_date:templateData.report_date,total_amount:templateData.total_amount,rowsCount:templateData.rows.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        doc.setData(templateData);

        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:615',message:'Before render',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
        // #endregion
        try {
          doc.render();
          // #region agent log
          fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:616',message:'Render completed successfully',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
          // #endregion
          
          // Post-render: Check if table rows need to be manually inserted
          // Docxtemplater may not process table row loops correctly without the table module
          const zipContent = doc.getZip();
          const documentXml = zipContent.files['word/document.xml'];
          if (documentXml && rows.length > 0) {
            let xmlContent = documentXml.asText();
            // #region agent log
            fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:625',message:'Checking document XML after render',data:{hasRowsLoop:xmlContent.includes('#rows')||xmlContent.includes('{#rows'),hasUnprocessedLoop:xmlContent.includes('{#rows}')||xmlContent.includes('{#rows}}'),xmlLength:xmlContent.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
            // #endregion
            
            // Check if there's an unprocessed loop pattern (both {#rows} and {#rows}} syntax)
            const hasUnprocessedLoop = xmlContent.includes('{#rows}') || xmlContent.includes('{#rows}}') || 
                             (xmlContent.includes('#rows') && !xmlContent.match(/<w:tr[\s\S]*?invoice_number[\s\S]*?<\/w:tr>/));
            
            if (hasUnprocessedLoop) {
              // #region agent log
              fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:632',message:'Unprocessed loop detected, will manually insert rows',data:{rowsToInsert:rows.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
              // #endregion
              
              // Find the table row template pattern - look for {#rows}...{/rows} in table structure
              // Match patterns like: {#rows}...{{invoice_number}}...{{expense_date}}...{/rows}
              const loopPatterns = [
                /{#rows}[\s\S]*?{\/rows}/,
                /{#rows}}[\s\S]*?{{\/rows}}/,
                /{#rows}[\s\S]*?{{\/rows}}/,
                /{#rows}}[\s\S]*?{\/rows}/
              ];
              
              let rowTemplate = null;
              let matchedPattern = null;
              
              for (const pattern of loopPatterns) {
                const match = xmlContent.match(pattern);
                if (match) {
                  matchedPattern = pattern;
                  rowTemplate = match[0];
                  break;
                }
              }
              
              if (rowTemplate) {
                // Extract the actual row XML structure (remove loop markers)
                // The row template should contain Word table row XML with placeholders
                let cleanRowTemplate = rowTemplate
                  .replace(/^{#rows}?}?/g, '')
                  .replace(/{\/rows}?}?$/g, '');
                
                // Build rows XML by replacing placeholders for each row
                let rowsXml = '';
                rows.forEach((rowData) => {
                  let rowXml = cleanRowTemplate;
                  // Replace all placeholders in the row template
                  Object.keys(rowData).forEach(key => {
                    const value = String(rowData[key] || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                    // Replace both {{key}} and {key} patterns
                    const regex1 = new RegExp(`{{${key}}}`, 'g');
                    const regex2 = new RegExp(`{${key}}`, 'g');
                    rowXml = rowXml.replace(regex1, value);
                    rowXml = rowXml.replace(regex2, value);
                  });
                  rowsXml += rowXml;
                });
                
                // Replace the loop pattern with actual rows
                xmlContent = xmlContent.replace(matchedPattern, rowsXml);
                zipContent.file('word/document.xml', xmlContent);
                // #region agent log
                fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:670',message:'Manually inserted table rows into XML',data:{rowsInserted:rows.length,patternMatched:!!matchedPattern},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
                // #endregion
              }
            }
          }
        } catch (renderError) {
          // #region agent log
          fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:618',message:'Render error',data:{error:renderError.message,errorName:renderError.name,properties:renderError.properties},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
          // #endregion
          throw renderError;
        }
        const out = doc.getZip().generate({ type: 'blob' });
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/23ecc1e7-66c8-4c9d-b471-4191135dd370',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'wordTemplateService.js:625',message:'Output blob generated',data:{blobSize:out.size,blobType:out.type},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
        // #endregion
        const url = URL.createObjectURL(out);
        const link = document.createElement('a');
        link.href = url;
        link.download = `expenses-report-${new Date().toISOString().split('T')[0]}.docx`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        return true;
      }

      // Fallback to programmatic document if no template provided
      const doc = await this.createExpensesDocument(data);
      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `expenses-report-${new Date().toISOString().split('T')[0]}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return true;
    } catch (error) {
      console.error('Error processing expenses Word template:', error);
      throw new Error('فشل في معالجة قالب Word للمصروفات');
    }
  }

  // Create expenses document
  async createExpensesDocument(data) {
    const { expenses = [], columns = {}, includeHeader = true, includeFooter = true } = data;

    const children = [];

    // Try to load header and watermark images from public
    let headerImageBuf = null;
    let watermarkImageBuf = null;
    try {
      const base = window.location?.origin || '';
      const headerRes = await fetch(`${base}/header.jpg`, { 
        cache: 'no-cache',
        mode: 'cors'
      });
      if (headerRes.ok) {
        const ab = await headerRes.arrayBuffer();
        headerImageBuf = new Uint8Array(ab);
        console.log('Header image loaded successfully');
      } else {
        console.log('Header image failed to load:', headerRes.status);
      }
    } catch (e) {
      console.log('Header image error:', e);
    }
    try {
      const base = window.location?.origin || '';
      const watermarkRes = await fetch(`${base}/watermark.jpg`, { 
        cache: 'no-cache',
        mode: 'cors'
      });
      if (watermarkRes.ok) {
        const ab = await watermarkRes.arrayBuffer();
        watermarkImageBuf = new Uint8Array(ab);
        console.log('Watermark image loaded successfully');
      } else {
        console.log('Watermark image failed to load:', watermarkRes.status);
      }
    } catch (e) {
      console.log('Watermark image error:', e);
    }

    if (includeHeader) {
      children.push(
        new Paragraph({ text: "مجزرة الملك", heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
        new Paragraph({ text: "تقرير المصروفات", heading: HeadingLevel.HEADING_2, alignment: AlignmentType.CENTER }),
        new Paragraph({ text: `تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}`, alignment: AlignmentType.CENTER }),
        new Paragraph({ text: "" })
      );
    }

    // Add watermark image (large, shadowed, behind text)
    if (watermarkImageBuf) {
      children.push(
        new Paragraph({
          children: [
            new ImageRun({
              data: watermarkImageBuf,
              transformation: { width: 400, height: 400 },
              floating: {
                behindDocument: true,
                horizontalPosition: { align: 'center' },
                verticalPosition: { align: 'center' },
                margins: { top: 0, bottom: 0, left: 0, right: 0 },
              },
            }),
          ],
        })
      );
    }

    // Build expenses table
    const headerCells = [];
    const columnKeys = Object.keys(columns).filter(k => columns[k]).reverse();
    const columnNames = {
      invoice_number: 'رقم الفاتورة',
      expense_date: 'تاريخ المصروف',
      category_name: 'الفئة',
      description: 'الوصف',
      amount: 'المبلغ',
      receipt_number: 'رقم الإيصال',
      remarks: 'ملاحظات',
      created_by_name: 'أنشئ بواسطة',
      created_date: 'تاريخ الإنشاء'
    };

    columnKeys.forEach(key => {
      headerCells.push(new TableCell({
        children: [new Paragraph({ text: columnNames[key] || key, alignment: AlignmentType.RIGHT })],
        width: { size: 100, type: WidthType.DXA },
      }));
    });

    const headerRow = new TableRow({ children: headerCells, tableHeader: true });

    const dataRows = [];
    let totalAmount = 0;
    const items = Array.isArray(expenses) ? expenses : [];
    items.forEach((row, idx) => {
      const cells = [];
      columnKeys.forEach(key => {
        if (key === 'invoice_number') {
          const autoNumber = (idx + 1);
          cells.push(new TableCell({ children: [new Paragraph({ text: String(autoNumber), alignment: AlignmentType.RIGHT })] }));
        } else if (key === 'amount') {
          totalAmount += parseFloat(row.amount || 0);
          cells.push(new TableCell({ children: [new Paragraph({ text: formatCurrency(row.amount), alignment: AlignmentType.RIGHT })] }));
        } else if (key === 'expense_date') {
          const txt = row.expense_date ? new Date(row.expense_date).toLocaleDateString('ar-EG') : '-';
          cells.push(new TableCell({ children: [new Paragraph({ text: txt, alignment: AlignmentType.RIGHT })] }));
        } else {
          const value = row[key];
          cells.push(new TableCell({ children: [new Paragraph({ text: value ? String(value) : '-', alignment: AlignmentType.RIGHT })] }));
        }
      });
      dataRows.push(new TableRow({ children: cells }));
    });

    // Totals row
    if (items.length > 0) {
      const totalCells = [];
      columnKeys.forEach(key => {
        if (key === 'expense_date') {
          totalCells.push(new TableCell({ children: [new Paragraph({ text: 'الإجمالي', alignment: AlignmentType.RIGHT })] }));
        } else if (key === 'amount') {
          totalCells.push(new TableCell({ children: [new Paragraph({ text: formatCurrency(totalAmount), alignment: AlignmentType.RIGHT })] }));
        } else {
          totalCells.push(new TableCell({ children: [new Paragraph({ text: '' })] }));
        }
      });
      dataRows.push(new TableRow({ children: totalCells }));
    }

    const expensesTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.RIGHT,
      rows: [headerRow, ...dataRows],
    });
    children.push(expensesTable);

    if (includeFooter) {
      children.push(
        new Paragraph({ text: '' }),
        new Paragraph({ text: `تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}`, alignment: AlignmentType.CENTER }),
        new Paragraph({ text: `عدد المصروفات: ${items.length}`, alignment: AlignmentType.CENTER })
      );
    }

    // Build header with image if available
    const section = {
      children,
    };
    if (headerImageBuf) {
      section.headers = {
        default: new Header({
          children: [
            new Paragraph({
              children: [
                new ImageRun({ 
                  data: headerImageBuf, 
                  transformation: { width: 500, height: 80 }
                }),
              ],
              alignment: AlignmentType.CENTER,
            }),
          ],
        }),
      };
    }

    return new Document({ sections: [section] });
  }

  // Create inventory table
  createInventoryTable(data) {
    const { data: inventory, selectedColumns, columnOrder } = data;

    // Create table headers - use column order if provided, otherwise reverse the order
    const headerCells = [];
    let columnKeys;
    if (columnOrder && columnOrder.length > 0) {
      // Use the provided column order, but only include selected columns
      columnKeys = columnOrder.filter(key => selectedColumns[key]).reverse(); // Reverse for RTL
    } else {
      // Fallback to original behavior
      columnKeys = Object.keys(selectedColumns).reverse(); // Reverse the column order
    }
    
    columnKeys.forEach(key => {
      if (selectedColumns[key]) {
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
        headerCells.push(
          new TableCell({
            children: [
              new Paragraph({
                text: columnNames[key],
                alignment: AlignmentType.RIGHT,
              })
            ],
            width: {
              size: 100,
              type: WidthType.DXA,
            },
          })
        );
      }
    });

    const headerRow = new TableRow({
      children: headerCells,
      tableHeader: true,
    });

    // Create data rows
    const dataRows = [];
    let totalQuantity = 0;
    let totalPieces = 0;
    let totalWeight = 0;
    let totalValue = 0;

    inventory.forEach(item => {
      const cells = [];
      
      // Use the same reversed column order for data cells
      columnKeys.forEach(key => {
        if (selectedColumns[key]) {
          if (key === 'item_name') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: item.item_name || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'item_type') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: item.item_type === 'chicken' ? 'دجاج كامل' : 'منتج مخصص',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'chicken_type') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: item.item_type === 'chicken' ? (item.chicken_type || '-') : '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'custom_item_name') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: item.item_type === 'custom' ? (item.custom_item_name || '-') : '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'quantity') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: `${item.number_of_packets} كارتون`,
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalQuantity += item.number_of_packets;
          } else if (key === 'total_pieces') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: `${item.total_pieces} قطعة`,
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalPieces += item.total_pieces;
          } else if (key === 'total_weight') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: item.total_weight ? `${item.total_weight} كجم` : '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            if (item.total_weight) totalWeight += parseFloat(item.total_weight);
          } else if (key === 'unit_price') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(item.unit_price),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalValue += parseFloat(item.unit_price) * item.number_of_packets;
          } else if (key === 'owner_type') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: item.owner_type || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'delivery_date') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: new Date(item.delivery_date).toLocaleDateString('ar-EG'),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          }
        }
      });
      
      dataRows.push(
        new TableRow({
          children: cells,
        })
      );
    });

    // Add totals row
    const totalCells = [];
    columnKeys.forEach(key => {
      if (selectedColumns[key]) {
        if (key === 'quantity') {
          totalCells.push(
            new TableCell({
              children: [
                new Paragraph({
                  text: `إجمالي: ${totalQuantity} كارتون`,
                  alignment: AlignmentType.RIGHT,
                })
              ],
            })
          );
        } else if (key === 'total_pieces') {
          totalCells.push(
            new TableCell({
              children: [
                new Paragraph({
                  text: `إجمالي: ${totalPieces} قطعة`,
                  alignment: AlignmentType.RIGHT,
                })
              ],
            })
          );
        } else if (key === 'total_weight') {
          totalCells.push(
            new TableCell({
              children: [
                new Paragraph({
                  text: `إجمالي: ${totalWeight.toFixed(2)} كجم`,
                  alignment: AlignmentType.RIGHT,
                })
              ],
            })
          );
        } else if (key === 'unit_price') {
          totalCells.push(
            new TableCell({
              children: [
                new Paragraph({
                  text: `إجمالي: ${formatCurrency(totalValue)}`,
                  alignment: AlignmentType.RIGHT,
                })
              ],
            })
          );
        } else {
          totalCells.push(
            new TableCell({
              children: [
                new Paragraph({
                  text: '',
                  alignment: AlignmentType.RIGHT,
                })
              ],
            })
          );
        }
      }
    });

    dataRows.push(
      new TableRow({
        children: totalCells,
        tableHeader: true,
      })
    );

    return new Table({
      width: {
        size: 100,
        type: WidthType.PERCENTAGE,
      },
      rows: [headerRow, ...dataRows],
    });
  }

  // Create inventory document
  async createInventoryDocument(data) {
    const { data: inventory, selectedColumns, includeHeader, includeFooter } = data;

    const children = [];

    // Add header if requested
    if (includeHeader) {
      children.push(
        new Paragraph({
          text: "مذبح الدجاج",
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          text: "تقرير المخزون",
          heading: HeadingLevel.HEADING_2,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          text: `تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}`,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({ text: "" }) // Empty line
      );
    }

    // Add the inventory table
    const inventoryTable = this.createInventoryTable(data);
    children.push(inventoryTable);

    // Add footer if requested
    if (includeFooter) {
      children.push(
        new Paragraph({ text: "" }), // Empty line
        new Paragraph({
          text: `تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}`,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          text: `عدد العناصر: ${inventory.length}`,
          alignment: AlignmentType.CENTER,
        })
      );
    }

    // Create the document
    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              margin: {
                top: 1440, // 1 inch
                right: 1440,
                bottom: 1440,
                left: 1440,
              },
            },
          },
          children: children,
        },
      ],
    });

    return doc;
  }

  // Create purchases table
  createPurchasesTable(data) {
    const { purchases, columns, columnOrder } = data;

    // Create table headers
    const headerCells = [];
    let columnKeys;
    if (columnOrder && columnOrder.length > 0) {
      columnKeys = columnOrder.filter(key => columns[key]).reverse();
    } else {
      columnKeys = Object.keys(columns).reverse();
    }
    
    columnKeys.forEach(key => {
      if (columns[key]) {
        const columnNames = {
          shipment_date: 'تاريخ الشحنة',
          supplier_name: 'اسم المورد',
          number_of_chickens: 'عدد الدجاج',
          total_weight: 'الوزن الإجمالي',
          total_amount: 'الإجمالي',
          paid_amount: 'المدفوع',
          payment_status: 'حالة الدفع'
        };
        headerCells.push(
          new TableCell({
            children: [
              new Paragraph({
                text: columnNames[key],
                alignment: AlignmentType.RIGHT,
              })
            ],
            width: {
              size: 100,
              type: WidthType.DXA,
            },
          })
        );
      }
    });

    const headerRow = new TableRow({
      children: headerCells,
      tableHeader: true,
    });

    // Create data rows
    const dataRows = [];
    let totalAmount = 0;
    let totalPaid = 0;
    let totalWeight = 0;
    let totalChickens = 0;

    purchases.forEach(purchase => {
      const cells = [];
      
      columnKeys.forEach(key => {
        if (columns[key]) {
          if (key === 'shipment_date') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: new Date(purchase.shipment_date).toLocaleDateString('ar-EG'),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'supplier_name') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: purchase.supplier_name || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'number_of_chickens') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: purchase.number_of_chickens?.toString() || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalChickens += parseInt(purchase.number_of_chickens || 0);
          } else if (key === 'total_weight') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: purchase.total_weight ? `${purchase.total_weight} كجم` : '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalWeight += parseFloat(purchase.total_weight || 0);
          } else if (key === 'total_amount') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(purchase.total_amount),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalAmount += parseFloat(purchase.total_amount || 0);
          } else if (key === 'paid_amount') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(purchase.paid_amount),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalPaid += parseFloat(purchase.paid_amount || 0);
          } else if (key === 'payment_status') {
            const statusMap = {
              'fully_paid': 'مدفوع بالكامل',
              'partially_paid': 'مدفوع جزئياً',
              'not_paid': 'غير مدفوع'
            };
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: statusMap[purchase.payment_status] || purchase.payment_status || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          }
        }
      });

      dataRows.push(
        new TableRow({
          children: cells,
        })
      );
    });

    // Add totals row
    if (purchases.length > 0) {
      const totalCells = [];
      columnKeys.forEach(key => {
        if (columns[key]) {
          if (key === 'shipment_date') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: "الإجمالي",
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'number_of_chickens') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: totalChickens.toString(),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'total_weight') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: `${totalWeight.toFixed(2)} كجم`,
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'total_amount') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(totalAmount),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'paid_amount') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(totalPaid),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else {
            totalCells.push(new TableCell({ children: [new Paragraph({ text: "" })] }));
          }
        }
      });

      dataRows.push(
        new TableRow({
          children: totalCells,
        })
      );
    }

    return new Table({
      width: {
        size: 100,
        type: WidthType.PERCENTAGE,
      },
      alignment: AlignmentType.RIGHT,
      rows: [headerRow, ...dataRows],
    });
  }

  // Create expenses table
  createExpensesTable(data) {
    const { expenses, columns, columnOrder } = data;

    // Create table headers
    const headerCells = [];
    let columnKeys;
    if (columnOrder && columnOrder.length > 0) {
      columnKeys = columnOrder.filter(key => columns[key]).reverse();
    } else {
      columnKeys = Object.keys(columns).reverse();
    }
    
    columnKeys.forEach(key => {
      if (columns[key]) {
        const columnNames = {
          expense_date: 'تاريخ المصروف',
          category: 'الفئة',
          description: 'الوصف',
          amount: 'المبلغ',
          receipt_number: 'رقم الإيصال',
          remarks: 'ملاحظات'
        };
        headerCells.push(
          new TableCell({
            children: [
              new Paragraph({
                text: columnNames[key],
                alignment: AlignmentType.RIGHT,
              })
            ],
            width: {
              size: 100,
              type: WidthType.DXA,
            },
          })
        );
      }
    });

    const headerRow = new TableRow({
      children: headerCells,
      tableHeader: true,
    });

    // Create data rows
    const dataRows = [];
    let totalAmount = 0;

    expenses.forEach(expense => {
      const cells = [];
      
      columnKeys.forEach(key => {
        if (columns[key]) {
          if (key === 'expense_date') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: new Date(expense.expense_date).toLocaleDateString('ar-EG'),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'category') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: expense.category || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'description') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: expense.description || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'amount') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(expense.amount),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
            totalAmount += parseFloat(expense.amount || 0);
          } else if (key === 'receipt_number') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: expense.receipt_number || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'remarks') {
            cells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: expense.remarks || '-',
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          }
        }
      });

      dataRows.push(
        new TableRow({
          children: cells,
        })
      );
    });

    // Add totals row
    if (expenses.length > 0) {
      const totalCells = [];
      columnKeys.forEach(key => {
        if (columns[key]) {
          if (key === 'expense_date') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: "الإجمالي",
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else if (key === 'amount') {
            totalCells.push(
              new TableCell({
                children: [
                  new Paragraph({
                    text: formatCurrency(totalAmount),
                    alignment: AlignmentType.RIGHT,
                  })
                ],
              })
            );
          } else {
            totalCells.push(new TableCell({ children: [new Paragraph({ text: "" })] }));
          }
        }
      });

      dataRows.push(
        new TableRow({
          children: totalCells,
        })
      );
    }

    return new Table({
      width: {
        size: 100,
        type: WidthType.PERCENTAGE,
      },
      alignment: AlignmentType.RIGHT,
      rows: [headerRow, ...dataRows],
    });
  }

  // Create financial summary section
  createFinancialSummarySection(data) {
    const { financialSummary } = data;
    
    const children = [];
    
    children.push(
      new Paragraph({
        text: "الملخص المالي",
        heading: HeadingLevel.HEADING_2,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({ text: "" })
    );

    // Create summary table
    const summaryTable = new Table({
      width: {
        size: 100,
        type: WidthType.PERCENTAGE,
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: [new Paragraph({ text: "إجمالي الإيرادات", alignment: AlignmentType.RIGHT })],
              width: { size: 50, type: WidthType.PERCENTAGE },
            }),
            new TableCell({
              children: [new Paragraph({ text: formatCurrency(financialSummary.totalRevenue), alignment: AlignmentType.RIGHT })],
              width: { size: 50, type: WidthType.PERCENTAGE },
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              children: [new Paragraph({ text: "إجمالي المصروفات", alignment: AlignmentType.RIGHT })],
            }),
            new TableCell({
              children: [new Paragraph({ text: formatCurrency(financialSummary.totalExpenses), alignment: AlignmentType.RIGHT })],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              children: [new Paragraph({ text: "صافي الربح", alignment: AlignmentType.RIGHT })],
            }),
            new TableCell({
              children: [new Paragraph({ text: formatCurrency(financialSummary.netProfit), alignment: AlignmentType.RIGHT })],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              children: [new Paragraph({ text: "نسبة الربحية", alignment: AlignmentType.RIGHT })],
            }),
            new TableCell({
              children: [new Paragraph({ text: `${financialSummary.profitMargin.toFixed(2)}%`, alignment: AlignmentType.RIGHT })],
            }),
          ],
        }),
      ],
    });

    children.push(summaryTable);
    return children;
  }

  // Create profit/loss section
  createProfitLossSection(data) {
    const { profitLossData } = data;
    
    const children = [];
    
    children.push(
      new Paragraph({
        text: "تقرير الأرباح والخسائر",
        heading: HeadingLevel.HEADING_2,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({ text: "" })
    );

    // Create profit/loss table
    const profitLossTable = new Table({
      width: {
        size: 100,
        type: WidthType.PERCENTAGE,
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: [new Paragraph({ text: "الإيرادات", heading: HeadingLevel.HEADING_3, alignment: AlignmentType.CENTER })],
              width: { size: 50, type: WidthType.PERCENTAGE },
            }),
            new TableCell({
              children: [new Paragraph({ text: "المصروفات", heading: HeadingLevel.HEADING_3, alignment: AlignmentType.CENTER })],
              width: { size: 50, type: WidthType.PERCENTAGE },
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({ text: `المبيعات: ${formatCurrency(profitLossData.sales)}` }),
                new Paragraph({ text: `إجمالي الإيرادات: ${formatCurrency(profitLossData.totalRevenue)}` }),
              ],
            }),
            new TableCell({
              children: [
                new Paragraph({ text: `المشتريات: ${formatCurrency(profitLossData.purchases)}` }),
                new Paragraph({ text: `المصروفات التشغيلية: ${formatCurrency(profitLossData.operationalExpenses)}` }),
                new Paragraph({ text: `إجمالي المصروفات: ${formatCurrency(profitLossData.totalExpenses)}` }),
              ],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              children: [new Paragraph({ text: "النتيجة النهائية", heading: HeadingLevel.HEADING_3, alignment: AlignmentType.CENTER })],
              columnSpan: 2,
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({ text: `صافي الربح/الخسارة: ${formatCurrency(profitLossData.netProfit)}` }),
                new Paragraph({ text: `نسبة الربحية: ${profitLossData.profitMargin.toFixed(2)}%` }),
              ],
              columnSpan: 2,
            }),
          ],
        }),
      ],
    });

    children.push(profitLossTable);
    return children;
  }

  // Create comprehensive report document
  async createComprehensiveReportDocument(data) {
    const { 
      salesData, 
      purchasesData, 
      expensesData, 
      inventoryData, 
      financialSummary, 
      profitLossData,
      dateRange 
    } = data;

    const children = [];

    // Determine report type and title
    let reportTitle = "التقرير المالي الشامل";
    let isComprehensive = false;
    
    if (salesData && purchasesData && expensesData && inventoryData && financialSummary && profitLossData) {
      reportTitle = "التقرير المالي الشامل";
      isComprehensive = true;
    } else if (salesData) {
      reportTitle = "تقرير المبيعات";
    } else if (purchasesData) {
      reportTitle = "تقرير المشتريات";
    } else if (expensesData) {
      reportTitle = "تقرير المصروفات";
    } else if (inventoryData) {
      reportTitle = "تقرير المخزون";
    } else if (financialSummary) {
      reportTitle = "الملخص المالي";
    } else if (profitLossData) {
      reportTitle = "تقرير الأرباح والخسائر";
    }

    // Add header
    children.push(
      new Paragraph({
        text: "مذبح الدجاج - النبراس",
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        text: reportTitle,
        heading: HeadingLevel.HEADING_2,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        text: `فترة التقرير: من ${dateRange.startDate} إلى ${dateRange.endDate}`,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        text: `تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}`,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({ text: "" })
    );

    // Add sales section
    if (salesData && salesData.items && salesData.items.length > 0) {
      children.push(
        new Paragraph({
          text: "تقرير المبيعات",
          heading: HeadingLevel.HEADING_2,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({ text: "" })
      );

      const salesTable = this.createSalesTable({
        sales: salesData.items,
        columns: {
          sale_date: true,
          customer_name: true,
          items_count: true,
          total_amount: true,
          paid_amount: true,
          remaining_amount: true,
          payment_method: true
        },
        columnOrder: [
          'sale_date',
          'customer_name',
          'items_count',
          'total_amount',
          'paid_amount',
          'remaining_amount',
          'payment_method'
        ]
      });
      children.push(salesTable);
      children.push(new Paragraph({ text: "" }));
    }

    // Add purchases section
    if (purchasesData && purchasesData.items && purchasesData.items.length > 0) {
      children.push(
        new Paragraph({
          text: "تقرير المشتريات",
          heading: HeadingLevel.HEADING_2,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({ text: "" })
      );

      const purchasesTable = this.createPurchasesTable({
        purchases: purchasesData.items,
        columns: {
          shipment_date: true,
          supplier_name: true,
          number_of_chickens: true,
          total_weight: true,
          total_amount: true,
          paid_amount: true,
          payment_status: true
        },
        columnOrder: [
          'shipment_date',
          'supplier_name',
          'number_of_chickens',
          'total_weight',
          'total_amount',
          'paid_amount',
          'payment_status'
        ]
      });
      children.push(purchasesTable);
      children.push(new Paragraph({ text: "" }));
    }

    // Add expenses section
    if (expensesData && expensesData.items && expensesData.items.length > 0) {
      children.push(
        new Paragraph({
          text: "تقرير المصروفات",
          heading: HeadingLevel.HEADING_2,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({ text: "" })
      );

      const expensesTable = this.createExpensesTable({
        expenses: expensesData.items,
        columns: {
          expense_date: true,
          category: true,
          description: true,
          amount: true,
          receipt_number: true,
          remarks: true
        },
        columnOrder: [
          'expense_date',
          'category',
          'description',
          'amount',
          'receipt_number',
          'remarks'
        ]
      });
      children.push(expensesTable);
      children.push(new Paragraph({ text: "" }));
    }

    // Add inventory section
    if (inventoryData && inventoryData.items && inventoryData.items.length > 0) {
      children.push(
        new Paragraph({
          text: "تقرير المخزون",
          heading: HeadingLevel.HEADING_2,
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({ text: "" })
      );

      const inventoryTable = this.createInventoryTable({
        data: inventoryData.items,
        selectedColumns: {
          item_name: true,
          item_type: true,
          quantity: true,
          total_pieces: true,
          total_weight: true,
          unit_price: true,
          owner_type: true
        },
        columnOrder: [
          'item_name',
          'item_type',
          'quantity',
          'total_pieces',
          'total_weight',
          'unit_price',
          'owner_type'
        ]
      });
      children.push(inventoryTable);
      children.push(new Paragraph({ text: "" }));
    }

    // Add financial summary section
    if (financialSummary) {
      children.push(...this.createFinancialSummarySection({ financialSummary }));
      children.push(new Paragraph({ text: "" }));
    }

    // Add profit/loss section
    if (profitLossData) {
      children.push(...this.createProfitLossSection({ profitLossData }));
      children.push(new Paragraph({ text: "" }));
    }

    // Add footer
    children.push(
      new Paragraph({ text: "" }),
      new Paragraph({
        text: `تم إنشاء هذا التقرير في ${new Date().toLocaleDateString('ar-EG')}`,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        text: "مذبح الدجاج - النبراس",
        alignment: AlignmentType.CENTER,
      })
    );

    // Create the document
    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              margin: {
                top: 1440,
                right: 1440,
                bottom: 1440,
                left: 1440,
              },
            },
          },
          children: children,
        },
      ],
    });

    return doc;
  }

  // Export comprehensive report
  async exportComprehensiveReport(data) {
    try {
      const doc = await this.createComprehensiveReportDocument(data);
      
      // Generate the document
      const blob = await Packer.toBlob(doc);
      
      // Determine filename based on report type
      let filename = "التقرير_المالي_الشامل";
      
      if (data.salesData && !data.purchasesData && !data.expensesData && !data.inventoryData && !data.financialSummary && !data.profitLossData) {
        filename = "تقرير_المبيعات";
      } else if (data.purchasesData && !data.salesData && !data.expensesData && !data.inventoryData && !data.financialSummary && !data.profitLossData) {
        filename = "تقرير_المشتريات";
      } else if (data.expensesData && !data.salesData && !data.purchasesData && !data.inventoryData && !data.financialSummary && !data.profitLossData) {
        filename = "تقرير_المصروفات";
      } else if (data.inventoryData && !data.salesData && !data.purchasesData && !data.expensesData && !data.financialSummary && !data.profitLossData) {
        filename = "تقرير_المخزون";
      } else if (data.financialSummary && !data.salesData && !data.purchasesData && !data.expensesData && !data.inventoryData && !data.profitLossData) {
        filename = "الملخص_المالي";
      } else if (data.profitLossData && !data.salesData && !data.purchasesData && !data.expensesData && !data.inventoryData && !data.financialSummary) {
        filename = "تقرير_الأرباح_والخسائر";
      }
      
      // Create download link
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filename}_${new Date().toISOString().split('T')[0]}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      return true;
    } catch (error) {
      console.error('Error exporting comprehensive report:', error);
      throw new Error('فشل في تصدير التقرير الشامل');
    }
  }
}

export default new WordTemplateService();
