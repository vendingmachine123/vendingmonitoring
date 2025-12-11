
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Product, SalesLog, DashboardStats } from '../types';

export const generatePDFReport = (
  products: Product[],
  logs: SalesLog[],
  stats: DashboardStats
) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  
  // -- Header --
  doc.setFontSize(22);
  doc.setTextColor(79, 70, 229); // Indigo-600
  doc.text("VendingMonitor Pro", 14, 20);
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Report Generated: ${new Date().toLocaleString()}`, 14, 28);
  
  doc.setDrawColor(226, 232, 240); // Slate-200
  doc.line(14, 32, pageWidth - 14, 32);

  // -- Summary Stats --
  let yPos = 45;
  doc.setFontSize(14);
  doc.setTextColor(30);
  doc.text("Executive Summary", 14, yPos);
  
  yPos += 10;
  const summaryData = [
    ['Total Revenue', `₱${stats.totalRevenue.toFixed(2)}`],
    ['Total Units Sold', `${stats.totalItemsSold}`],
    ['Out of Stock Items', `${stats.outOfStockCount}`],
    ['Low Stock Items', `${stats.lowStockCount}`]
  ];

  autoTable(doc, {
    startY: yPos,
    head: [['Metric', 'Value']],
    body: summaryData,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229], textColor: 255 },
    columnStyles: { 0: { fontStyle: 'bold' } },
    margin: { left: 14, right: 14 },
    tableWidth: 100
  });

  // -- Out of Stock & Low Stock Items --
  const outOfStock = products.filter(p => p.stock === 0);
  const lowStock = products.filter(p => p.stock > 0 && p.stock < p.maxStock * 0.25);
  
  if (outOfStock.length > 0 || lowStock.length > 0) {
      yPos = (doc as any).lastAutoTable.finalY + 15;
      doc.setFontSize(14);
      doc.setTextColor(185, 28, 28); // Red-700
      doc.text("Critical Inventory Alerts", 14, yPos);
      
      const alertBody = [
          ...outOfStock.map(p => [p.slot, p.name, 'OUT OF STOCK', '0']),
          ...lowStock.map(p => [p.slot, p.name, 'LOW STOCK', `${p.stock}/${p.maxStock}`])
      ];

      autoTable(doc, {
        startY: yPos + 5,
        head: [['Slot', 'Product', 'Status', 'Level']],
        body: alertBody,
        theme: 'striped',
        headStyles: { fillColor: [185, 28, 28] },
      });
  }

  // -- Recent Sales Log --
  yPos = (doc as any).lastAutoTable.finalY + 15;
  
  // Check page break
  if (yPos > doc.internal.pageSize.height - 40) {
      doc.addPage();
      yPos = 20;
  }

  doc.setFontSize(14);
  doc.setTextColor(30);
  doc.text("Recent Sales Activity (Last 50 Transactions)", 14, yPos);

  const salesData = logs
    .slice(-50)
    .reverse() // Newest first
    .map(log => [
        new Date(log.timestamp).toLocaleDateString(),
        new Date(log.timestamp).toLocaleTimeString(),
        log.productName,
        `₱${log.price.toFixed(2)}`
    ]);

  autoTable(doc, {
    startY: yPos + 5,
    head: [['Date', 'Time', 'Product', 'Amount']],
    body: salesData,
    theme: 'striped',
    headStyles: { fillColor: [51, 65, 85] }, // Slate-700
  });

  // Footer
  const pageCount = (doc as any).internal.getNumberOfPages();
  for(let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, doc.internal.pageSize.height - 10, { align: 'center' });
  }

  doc.save(`VendingReport_${new Date().toISOString().split('T')[0]}.pdf`);
};
