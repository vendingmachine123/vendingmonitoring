import React, { useEffect, useState, useMemo } from 'react';
import { Product, SalesLog, DashboardStats, AdminLog } from './types';
import { dataService } from './services/dataService';
import { StatCard } from './components/StatCard';
import { ProductGrid } from './components/ProductGrid';
import { SalesChart } from './components/SalesChart';
import { EditProductModal } from './components/EditProductModal';
import { ConfirmationModal } from './components/ConfirmationModal';
import { Sidebar } from './components/Sidebar';
import { generatePDFReport } from './services/pdfService';

const App: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [logs, setLogs] = useState<SalesLog[]>([]);
  const [adminLogs, setAdminLogs] = useState<AdminLog[]>([]);
  const [lastEvent, setLastEvent] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Sorting State
  const [sortConfig, setSortConfig] = useState<{ key: 'name' | 'stock' | 'id'; direction: 'asc' | 'desc' }>({ key: 'id', direction: 'asc' });

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete Confirmation State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Initialize and Subscribe
  useEffect(() => {
    const fetchData = () => {
      setProducts(dataService.getProducts());
      setLogs(dataService.getLogs());
      setAdminLogs(dataService.getAdminLogs());
    };

    fetchData(); // Initial load

    // Subscribe to changes (Simulating Realtime Listener)
    const unsubscribe = dataService.subscribe(() => {
      fetchData();
    });

    return () => unsubscribe();
  }, []);

  // Show toast on event
  useEffect(() => {
    if (lastEvent) {
      const timer = setTimeout(() => setLastEvent(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [lastEvent]);

  // Derived Stats
  const stats: DashboardStats = useMemo(() => {
    // UPDATED: Calculate stats directly from current product state as requested.
    // This ensures that 'Total Sold' matches the sum of 'Sold' counts displayed on product cards
    // and 'Total Revenue' strictly follows the formula: Sum(Product Sold Count * Current Product Price).
    const totalRevenue = products.reduce((sum, p) => sum + (p.price * p.sold), 0);
    const totalItemsSold = products.reduce((sum, p) => sum + p.sold, 0);
    
    // Stock counts reflect current state (snapshot)
    const lowStockCount = products.filter(p => p.stock > 0 && p.stock < p.maxStock * 0.25).length;
    const outOfStockCount = products.filter(p => p.stock === 0).length;
    
    return { totalRevenue, totalItemsSold, lowStockCount, outOfStockCount };
  }, [products]);

  const lowStockItems = useMemo(() => products.filter(p => p.stock > 0 && p.stock < p.maxStock * 0.25), [products]);
  const outOfStockItems = useMemo(() => products.filter(p => p.stock === 0), [products]);

  // Sorting Logic
  const sortedProducts = useMemo(() => {
    const sorted = [...products];
    if (sortConfig.key === 'name') {
        sorted.sort((a, b) => sortConfig.direction === 'asc' 
            ? a.name.localeCompare(b.name) 
            : b.name.localeCompare(a.name));
    } else if (sortConfig.key === 'stock') {
        sorted.sort((a, b) => sortConfig.direction === 'asc' 
            ? a.stock - b.stock 
            : b.stock - a.stock);
    } else {
        // Default ID sort (numeric aware if possible)
        sorted.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    }
    return sorted;
  }, [products, sortConfig]);

  const handleSort = (key: 'name' | 'stock') => {
      setSortConfig(current => {
          if (current.key === key) {
               return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
          }
          return { key, direction: 'asc' }; // Default to asc (A-Z or Low-High)
      });
  };

  // Handlers
  const handleRestock = async (id: string) => {
    try {
        await dataService.restockProduct(id);
        const product = products.find(p => p.id === id);
        setLastEvent(`Restocked: ${product?.name}`);
    } catch (err) {
        console.error("Restock failed", err);
        setLastEvent("Failed to restock");
    }
  };

  const handleDispense = async (id: string) => {
    try {
        await dataService.dispenseProduct(id);
        const product = products.find(p => p.id === id);
        setLastEvent(`IR Sensor Detected: ${product?.name} Dispensed`);
    } catch (err) {
        console.error("Dispense failed", err);
        setLastEvent("Dispense failed");
    }
  };

  // Open Delete Confirmation
  const confirmDelete = (id: string) => {
    setProductToDelete(id);
    setIsDeleteModalOpen(true);
  };

  // Execute Delete
  const handleExecuteDelete = () => {
    if (productToDelete) {
        setIsDeleting(true);
        dataService.deleteProduct(productToDelete)
            .then(() => {
                setLastEvent(`Product Deleted Successfully`);
                setIsDeleteModalOpen(false);
                setProductToDelete(null);
            })
            .catch(err => {
                console.error(err);
                setLastEvent("Failed to delete product");
            })
            .finally(() => {
                setIsDeleting(false);
            });
    }
  };

  const handleEditClick = (product: Product) => {
    setEditingProduct(product);
    setIsEditModalOpen(true);
  };

  const handleSaveProduct = async (updatedProduct: Product) => {
    setIsSaving(true);
    try {
        // 1. Identify if this is a Row Update (Name/Price changes apply to whole row)
        // We assume products in the same row share the same starting letter of slot (A1, A2...)
        const rowLetter = updatedProduct.slot.charAt(0);
        
        // Find all products in this row
        const rowProducts = products.filter(p => p.slot.startsWith(rowLetter));

        // Create update promises
        const updatePromises = rowProducts.map(p => {
            // Base update: Sync Name and Price for everyone in the row
            const updatePayload = {
                ...p,
                name: updatedProduct.name,
                price: updatedProduct.price,
                // If it's the specific item being edited, update its Stock and Sold too
                ...(p.id === updatedProduct.id ? {
                    stock: updatedProduct.stock,
                    sold: updatedProduct.sold
                } : {})
            };
            return dataService.updateProduct(updatePayload);
        });

        await Promise.all(updatePromises);
        
        setIsEditModalOpen(false);
        setEditingProduct(null);
        setLastEvent(`Updated Row ${rowLetter}: ${updatedProduct.name}`);
    } catch (err) {
        console.error("Error saving product:", err);
        setLastEvent("Failed to update product");
    } finally {
        setIsSaving(false);
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  const handleDownloadPDF = () => {
    generatePDFReport(products, logs, stats);
    setLastEvent("Report downloaded successfully");
  };

  // Render Logic
  const renderContent = () => {
    switch(activeTab) {
        case 'dashboard':
            return (
                <div className="space-y-8 animate-fade-in max-w-[1600px] mx-auto pb-10">
                    {/* Top Stats Row */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                    <StatCard 
                        title="Total Revenue" 
                        value={`₱${stats.totalRevenue.toFixed(2)}`} 
                        icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                    />
                    <StatCard 
                        title="Total Sold" 
                        value={stats.totalItemsSold} 
                        icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>}
                        colorClass="bg-white"
                    />
                    <StatCard 
                        title="Out of Stock" 
                        value={stats.outOfStockCount} 
                        icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>}
                        colorClass={stats.outOfStockCount > 0 ? "bg-red-50 border-red-100" : "bg-white"}
                        trend={stats.outOfStockCount > 0 ? "Action Required" : undefined}
                    />
                    <StatCard 
                        title="Low Stock" 
                        value={stats.lowStockCount} 
                        icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                        colorClass={stats.lowStockCount > 0 ? "bg-amber-50 border-amber-100" : "bg-white"}
                    />
                    </div>

                    {/* Main Inventory List */}
                    <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-8">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                            <div>
                                <h2 className="text-xl font-bold text-slate-800 tracking-tight">Inventory Management</h2>
                                <p className="text-sm text-slate-500 mt-1">Real-time overview of current stock levels.</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-xs text-slate-400 font-bold uppercase tracking-wide mr-1">Sort by:</span>
                                
                                {/* Sort by Name */}
                                <button 
                                    onClick={() => handleSort('name')}
                                    className={`
                                        flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all border
                                        ${sortConfig.key === 'name' 
                                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700'}
                                    `}
                                >
                                    Name
                                    {sortConfig.key === 'name' && (
                                        <svg className={`w-3.5 h-3.5 transition-transform ${sortConfig.direction === 'desc' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                    )}
                                </button>

                                {/* Sort by Quantity */}
                                <button 
                                    onClick={() => handleSort('stock')}
                                    className={`
                                        flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all border
                                        ${sortConfig.key === 'stock' 
                                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700'}
                                    `}
                                >
                                    Quantity
                                    {sortConfig.key === 'stock' && (
                                        <svg className={`w-3.5 h-3.5 transition-transform ${sortConfig.direction === 'desc' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                    )}
                                </button>
                            </div>
                        </div>
                        <ProductGrid 
                            products={sortedProducts} 
                            onRestock={handleRestock} 
                            onDispense={handleDispense}
                            onEdit={handleEditClick}
                            onDelete={confirmDelete}
                        />
                    </section>
                </div>
            );
        case 'reports':
            return (
                <div className="space-y-8 animate-fade-in max-w-[1600px] mx-auto pb-10">
                    {/* Charts Row */}
                    <div className="w-full">
                        <SalesChart logs={logs} />
                    </div>

                    {/* Report Tables Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Out of Stock Report */}
                        <div className="bg-white rounded-xl border border-red-100 shadow-sm overflow-hidden">
                            <div className="px-6 py-5 border-b border-red-100 bg-red-50/50 flex justify-between items-center">
                                <h3 className="font-bold text-red-700 flex items-center gap-2">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                                    Out of Stock Report
                                </h3>
                                <span className="px-2.5 py-0.5 bg-red-100 text-red-700 text-xs font-bold rounded-full">{outOfStockItems.length} items</span>
                            </div>
                            {outOfStockItems.length === 0 ? (
                                <div className="p-12 text-center text-slate-400 text-sm">No items are currently out of stock.</div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="text-xs text-red-500 uppercase bg-red-50/30">
                                            <tr>
                                                <th className="px-6 py-3 font-semibold">ID</th>
                                                <th className="px-6 py-3 font-semibold">Product Name</th>
                                                <th className="px-6 py-3 font-semibold text-right">Max Capacity</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-red-50">
                                            {outOfStockItems.map(p => (
                                                <tr key={p.id} className="hover:bg-red-50/20">
                                                    <td className="px-6 py-3 font-mono text-slate-500">#{p.id.replace(/^p/, '')}</td>
                                                    <td className="px-6 py-3 font-medium text-slate-800">{p.name}</td>
                                                    <td className="px-6 py-3 text-right text-slate-500">{p.maxStock}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* Low Stock Report */}
                        <div className="bg-white rounded-xl border border-amber-100 shadow-sm overflow-hidden">
                            <div className="px-6 py-5 border-b border-amber-100 bg-amber-50/50 flex justify-between items-center">
                                <h3 className="font-bold text-amber-700 flex items-center gap-2">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                    Low Stock Report
                                </h3>
                                <span className="px-2.5 py-0.5 bg-amber-100 text-amber-700 text-xs font-bold rounded-full">{lowStockItems.length} items</span>
                            </div>
                            {lowStockItems.length === 0 ? (
                                <div className="p-12 text-center text-slate-400 text-sm">No items are running low.</div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="text-xs text-amber-500 uppercase bg-amber-50/30">
                                            <tr>
                                                <th className="px-6 py-3 font-semibold">ID</th>
                                                <th className="px-6 py-3 font-semibold">Product Name</th>
                                                <th className="px-6 py-3 font-semibold text-right">Current / Max</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-amber-50">
                                            {lowStockItems.map(p => (
                                                <tr key={p.id} className="hover:bg-amber-50/20">
                                                    <td className="px-6 py-3 font-mono text-slate-500">#{p.id.replace(/^p/, '')}</td>
                                                    <td className="px-6 py-3 font-medium text-slate-800">{p.name}</td>
                                                    <td className="px-6 py-3 text-right font-bold text-amber-600">{p.stock} / {p.maxStock}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            );
        case 'refills':
            // Filter logs to only show REFILL events
            const refillLogs = adminLogs.filter(log => log.type === 'REFILL');

            return (
                <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-10">
                    <div className="flex items-center justify-between mb-4">
                         <div>
                            <h2 className="text-xl font-bold text-slate-800">Refill History</h2>
                            <p className="text-sm text-slate-500">Log of all inventory restocking events.</p>
                         </div>
                    </div>
                    
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                        {refillLogs.length === 0 ? (
                            <div className="p-16 text-center text-slate-400 flex flex-col items-center">
                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                    <svg className="w-8 h-8 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                </div>
                                No restocking activity recorded yet.
                            </div>
                        ) : (
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider text-xs">
                                    <tr>
                                        <th className="px-6 py-4">Product</th>
                                        <th className="px-6 py-4">Details</th>
                                        <th className="px-6 py-4 text-right">Time</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {refillLogs.map(log => (
                                        <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-slate-800">{log.productName}</td>
                                            <td className="px-6 py-4 text-slate-600">{log.details}</td>
                                            <td className="px-6 py-4 text-right text-slate-500 font-mono text-xs">
                                                {new Date(log.timestamp).toLocaleDateString()} {new Date(log.timestamp).toLocaleTimeString()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            );
        default:
            return <div className="p-8 text-center text-slate-400">Section under maintenance</div>;
    }
  };

  return (
    <div className="h-screen bg-[#f8fafc] text-slate-900 font-sans flex flex-col overflow-hidden">
      
      {/* Toast Notification */}
      {lastEvent && (
        <div className="fixed top-6 right-6 bg-slate-900 text-white pl-4 pr-6 py-3 rounded-lg shadow-2xl z-[70] animate-bounce-in flex items-center gap-3 border border-slate-800">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.5)]"></div>
          <span className="font-medium text-sm">{lastEvent}</span>
        </div>
      )}

      {/* FAB - Download Report (Visible only on Reports Tab) */}
      {activeTab === 'reports' && (
        <button 
            onClick={handleDownloadPDF}
            className="fixed bottom-6 right-6 z-[60] bg-indigo-600 text-white p-4 rounded-full shadow-xl hover:bg-indigo-700 hover:scale-110 transition-all group flex items-center gap-2 pr-6 animate-fade-in-up"
            title="Download Report"
        >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            <span className="font-bold text-sm">Download Report</span>
        </button>
      )}

      {/* Edit Modal */}
      <EditProductModal 
        isOpen={isEditModalOpen} 
        product={editingProduct} 
        onClose={() => setIsEditModalOpen(false)} 
        onSave={handleSaveProduct}
        isSaving={isSaving}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        title="Delete Product"
        message="Are you sure you want to permanently delete this product? This action cannot be undone."
        confirmLabel="Delete Product"
        type="danger"
        isProcessing={isDeleting}
        onConfirm={handleExecuteDelete}
        onCancel={() => setIsDeleteModalOpen(false)}
      />

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div 
            className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsMobileMenuOpen(false)}
          ></div>
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-white shadow-2xl p-6 animate-slide-in-left">
            <div className="flex items-center gap-3 mb-10 mt-2">
              <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-indigo-200">V</div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-none">Vending</h1>
                <span className="text-xs text-indigo-600 font-bold uppercase tracking-wider">Monitor Pro</span>
              </div>
            </div>
            <Sidebar activeTab={activeTab} onTabChange={handleTabChange} mobile />
          </div>
        </div>
      )}

      {/* Header - Fixed & Full Width */}
      <header className="bg-white border-b border-slate-200 shrink-0 h-16 relative z-40">
        <div className="w-full h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Hamburger Button */}
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold shadow-md shadow-indigo-100 hidden lg:flex">V</div>
              <h1 className="text-lg font-bold text-slate-800 tracking-tight flex flex-col leading-tight">
                <span>Vending<span className="text-indigo-600">Monitor</span></span>
              </h1>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-4">
             {/* Notification Button */}
             <button className="relative p-2 text-slate-400 hover:text-slate-600 transition-colors rounded-full hover:bg-slate-100">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                
                {/* Badge Logic */}
                {(stats.outOfStockCount > 0 || stats.lowStockCount > 0) && (
                  <span className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full border-2 border-white ${stats.outOfStockCount > 0 ? 'bg-red-500' : 'bg-amber-500'}`}></span>
                )}
             </button>

             {/* User Profile */}
             <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white font-bold shadow-md shadow-indigo-100 ring-2 ring-white cursor-pointer hover:shadow-lg transition-shadow">
                A
             </div>
          </div>
        </div>
      </header>

      {/* Main Layout - Fixed Body with Independent Scrolling */}
      <div className="flex flex-1 overflow-hidden relative">
            
            {/* Desktop Sidebar (Fixed Left) */}
            <aside className="hidden lg:block w-64 bg-white border-r border-slate-200 shrink-0 overflow-y-auto">
               <Sidebar activeTab={activeTab} onTabChange={handleTabChange} />
            </aside>

            {/* Content Area (Scrollable) */}
            <main className="flex-1 overflow-y-auto p-6 lg:p-10 bg-slate-50/50">
               {renderContent()}
            </main>

      </div>
    </div>
  );
};

export default App;