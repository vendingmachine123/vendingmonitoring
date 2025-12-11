import React, { useMemo } from 'react';
import { Product } from '../types';

interface ProductGridProps {
  products: Product[];
  onRestock: (id: string) => void;
  onDispense: (id: string) => void;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
}

export const ProductGrid: React.FC<ProductGridProps> = ({ products, onRestock, onDispense, onEdit, onDelete }) => {
  
  // Group products by Row (first letter of slot)
  const groupedProducts = useMemo(() => {
    const groups: Record<string, Product[]> = {};
    products.forEach(p => {
      const rowKey = p.slot.charAt(0).toUpperCase();
      if (!groups[rowKey]) {
        groups[rowKey] = [];
      }
      groups[rowKey].push(p);
    });
    
    // Sort rows (A, B, C, D) and items within rows (1-7)
    const sortedGroups: Record<string, Product[]> = {};
    Object.keys(groups).sort().forEach(key => {
        sortedGroups[key] = groups[key].sort((a, b) => 
            a.slot.localeCompare(b.slot, undefined, { numeric: true })
        );
    });

    return sortedGroups;
  }, [products]);

  return (
    <div className="flex flex-col gap-6">
      {(Object.entries(groupedProducts) as [string, Product[]][]).map(([rowKey, rowProducts]) => {
        const representative = rowProducts[0]; // Assume first product defines the row info
        const totalRowStock = rowProducts.reduce((sum, p) => sum + p.stock, 0);
        const maxRowStock = rowProducts.reduce((sum, p) => sum + p.maxStock, 0);
        const totalRowSold = rowProducts.reduce((sum, p) => sum + p.sold, 0);
        
        return (
          <div key={rowKey} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col xl:flex-row">
            
            {/* Row Header Info - Left Side */}
            <div className="w-full xl:w-72 bg-slate-50/50 p-6 border-b xl:border-b-0 xl:border-r border-slate-200 flex flex-col justify-center relative group/header transition-colors hover:bg-slate-50">
                <div className="flex items-center gap-4 mb-5">
                    <div className="w-14 h-14 bg-white rounded-xl border border-slate-200 flex items-center justify-center text-2xl font-bold text-slate-700 shadow-sm group-hover/header:border-indigo-200 group-hover/header:text-indigo-600 transition-colors">
                        {rowKey}
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 leading-tight">{representative.name}</h3>
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-1 inline-block">
                            {representative.category}
                        </span>
                    </div>
                </div>
                
                <div className="space-y-3 pl-1">
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500 font-medium">Price</span>
                        <span className="font-bold text-slate-800 text-base">₱{representative.price.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500 font-medium">Sold</span>
                        <span className="font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{totalRowSold} units</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500 font-medium">Stock Level</span>
                        <span className="font-mono font-bold text-slate-700">{totalRowStock} / {maxRowStock}</span>
                    </div>
                </div>

                <div className="mt-6 pt-6 border-t border-slate-200">
                    <button 
                       onClick={() => onEdit(representative)}
                       className="w-full py-2.5 bg-white border border-slate-200 text-slate-600 text-sm font-bold rounded-lg hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm flex items-center justify-center gap-2"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        Edit Row Details
                    </button>
                </div>
            </div>

            {/* Coils Grid - Right Side */}
            <div className="flex-1 p-6 bg-white">
                <div className="flex justify-between items-center mb-5">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                        Row {rowKey} Slots ({rowKey}1 - {rowKey}{rowProducts.length})
                    </h4>
                </div>
                
                {/* 
                   Grid Layout Strategy:
                   - Mobile: 2 cols
                   - Tablet (md): 3-4 cols
                   - Desktop (xl): Strictly 7 cols to represent the physical shelf 
                */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7 gap-4">
                    {rowProducts.map((product) => {
                        const isLow = product.stock > 0 && product.stock <= 3;
                        const isEmpty = product.stock === 0;
                        const fillPercent = (product.stock / product.maxStock) * 100;
                        
                        return (
                            <div key={product.id} className="relative group">
                                <div className={`
                                    h-36 rounded-xl border flex flex-col justify-between p-3 transition-all duration-300 relative overflow-hidden bg-white
                                    ${isEmpty 
                                        ? 'border-red-200 shadow-[0_0_0_1px_rgba(239,68,68,0.1)] bg-red-50/10' 
                                        : isLow 
                                            ? 'border-amber-200 hover:border-amber-300' 
                                            : 'border-slate-200 hover:border-indigo-300 hover:shadow-lg hover:-translate-y-1'}
                                `}>
                                    
                                    {/* Slot ID Header */}
                                    <div className="flex justify-between items-center z-10">
                                        <span className={`text-sm font-bold font-mono tracking-tight ${isEmpty ? 'text-red-500' : 'text-slate-500'}`}>
                                            {product.slot}
                                        </span>
                                        {isEmpty ? (
                                            <span className="text-[10px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded tracking-wide">EMPTY</span>
                                        ) : (
                                            <div className={`w-2 h-2 rounded-full ${isLow ? 'bg-amber-400' : 'bg-emerald-400'}`}></div>
                                        )}
                                    </div>

                                    {/* Visual Stock Circle */}
                                    <div className="flex-1 flex flex-col items-center justify-center z-10 my-1">
                                        <div className={`
                                            w-12 h-12 rounded-full border-[3px] flex items-center justify-center transition-colors duration-500
                                            ${isEmpty ? 'border-red-100 bg-red-50 text-red-500' : 'border-slate-100 bg-slate-50 text-slate-700 group-hover:border-indigo-100 group-hover:text-indigo-700'}
                                        `}>
                                             <span className="text-lg font-bold">
                                                {product.stock}
                                             </span>
                                        </div>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden z-10">
                                        <div 
                                            className={`h-full rounded-full transition-all duration-500 ${isEmpty ? 'bg-red-500' : isLow ? 'bg-amber-400' : 'bg-emerald-500'}`}
                                            style={{ width: `${fillPercent}%` }}
                                        ></div>
                                    </div>

                                    {/* Hover Actions Overlay */}
                                    <div className="absolute inset-0 bg-slate-900/5 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-all duration-200 flex flex-col items-center justify-center gap-2 z-20">
                                         <button 
                                            onClick={() => onDispense(product.id)}
                                            disabled={isEmpty}
                                            className="w-20 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-indigo-700 hover:scale-105 transition-all flex items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                                            title="Simulate IR Sensor Detect"
                                         >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
                                            Dispense
                                         </button>
                                         <button 
                                            onClick={() => onRestock(product.id)}
                                            className="w-20 py-1.5 bg-white text-emerald-600 text-xs font-bold rounded-lg shadow-sm hover:bg-emerald-50 hover:scale-105 transition-all flex items-center justify-center gap-1"
                                         >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                                            Refill
                                         </button>
                                         <button 
                                            onClick={() => onDelete(product.id)}
                                            className="w-20 py-1.5 bg-white text-red-500 text-xs font-bold rounded-lg shadow-sm hover:bg-red-50 hover:scale-105 transition-all flex items-center justify-center gap-1"
                                         >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                            Delete
                                         </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

          </div>
        );
      })}
    </div>
  );
};