import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Convert camelCase to readable format
const formatColumnName = (key) => {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim();
};

// Dynamically get columns from registration data
const getExportColumns = (registrations) => {
  if (!registrations || registrations.length === 0) {
    return [];
  }
  
  const excludeFields = ['id', 'eventId'];
  const firstReg = registrations[0];
  const keys = Object.keys(firstReg).filter(key => !excludeFields.includes(key));
  
  return keys.map(key => ({
    key: key,
    label: formatColumnName(key)
  }));
};

export const exportToExcel = (registrations, getEventName) => {
  if (!registrations || registrations.length === 0) {
    alert('No data to export');
    return;
  }

  const columns = getExportColumns(registrations);
  
  // Prepare data for Excel dynamically
  const excelData = registrations.map((reg, index) => {
    const row = { 'S.No': index + 1 };
    columns.forEach(column => {
      const value = reg[column.key];
      
      // Handle date fields
      if (column.key.toLowerCase().includes('date') || column.key.toLowerCase().includes('at')) {
        if (value) {
          try {
            const date = new Date(value);
            if (!isNaN(date.getTime())) {
              row[column.label] = date.toLocaleString();
            } else {
              row[column.label] = value || '';
            }
          } catch (e) {
            row[column.label] = value || '';
          }
        } else {
          row[column.label] = '';
        }
      } else if (value === null || value === undefined) {
        row[column.label] = '';
      } else if (typeof value === 'object') {
        row[column.label] = JSON.stringify(value);
      } else {
        row[column.label] = value;
      }
    });
    return row;
  });

  // Create workbook and worksheet
  const ws = XLSX.utils.json_to_sheet(excelData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Registrations');

  // Auto-size columns dynamically (default width)
  ws['!cols'] = [{ wch: 5 }, ...columns.map(() => ({ wch: 20 }))];

  // Generate filename with timestamp
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `BUC_Registrations_${timestamp}.xlsx`;

  // Save file
  XLSX.writeFile(wb, filename);
};

export const exportToPDF = (registrations, getEventName) => {
  if (!registrations || registrations.length === 0) {
    alert('No data to export');
    return;
  }

  const columns = getExportColumns(registrations);
  const doc = new jsPDF('landscape', 'mm', 'a4');
  
  // Title
  doc.setFontSize(18);
  doc.setTextColor(255, 102, 0);
  doc.text('BUC India - Event Registrations', 14, 15);
  
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 22);
  doc.text(`Total Registrations: ${registrations.length}`, 14, 28);

  // Prepare table data dynamically
  const tableData = registrations.map((reg, index) => {
    return [
      index + 1,
      ...columns.map(column => {
        const value = reg[column.key];
        
        // Handle date fields
        if (column.key.toLowerCase().includes('date') || column.key.toLowerCase().includes('at')) {
          if (value) {
            try {
              const date = new Date(value);
              if (!isNaN(date.getTime())) {
                return date.toLocaleDateString();
              }
            } catch (e) {
              // Not a valid date
            }
          }
          return value || '-';
        }
        
        if (value === null || value === undefined || value === '') {
          return '-';
        }
        
        if (typeof value === 'object') {
          return JSON.stringify(value);
        }
        
        return value;
      })
    ];
  });

  // Add table with dynamic headers
  doc.autoTable({
    startY: 35,
    head: [['S.No', ...columns.map(col => col.label)]],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [255, 102, 0],
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    alternateRowStyles: {
      fillColor: [45, 45, 45]
    },
    styles: {
      textColor: [255, 255, 255],
      fontSize: 6,
      cellPadding: 2
    },
    margin: { left: 14, right: 14 },
    tableWidth: 'wrap'
  });

  // Generate filename with timestamp
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `BUC_Registrations_${timestamp}.pdf`;

  // Save file
  doc.save(filename);
};