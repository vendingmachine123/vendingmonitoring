
import React, { useState, useEffect } from 'react';
import { Product } from '../types';

interface EditProductModalProps {
  isOpen: boolean;
  product: Product | null;
  onClose: () => void;
  onSave: (product: Product) => void;
  isSaving?: boolean;
}

export const EditProductModal: React.FC<EditProductModalProps> = ({ isOpen, product, onClose, onSave, isSaving = false }) => {
  // We use a flexible state to handle string inputs for numbers during editing
  const [formData, setFormData] = useState<any>(null);

  useEffect(() => {
    if (product) {
        setFormData({
            ...product,
            price: product.price ?? 0,
            stock: product.stock ?? 0,
            sold: product.sold ?? 0,
            name: product.name ?? ''
        });
    }
  }, [product, isOpen]);

  if (!isOpen || !formData) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev: any) => ({
        ...prev,
        [name]: value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData) {
        // Convert back to numbers before saving
        const submissionData: Product = {
            ...formData,
            price: parseFloat(formData.price),
            stock: parseInt(formData.stock),
            sold: parseInt(formData.sold),
            // Ensure we keep strict types
            maxStock: parseInt(formData.maxStock || '7'),
        };
        onSave(submissionData);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" 
        onClick={!isSaving ? onClose : undefined}
      ></div>

      {/* Modal */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in-up relative z-10 border border-slate-100">
        <div className="bg-slate-50/80 border-b border-slate-100 px-6 py-4 flex justify-between items-center backdrop-blur-sm">
            <h2 className="text-lg font-bold text-slate-800">Edit Product</h2>
            <button 
                onClick={onClose} 
                disabled={isSaving}
                className="text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-50"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Primary Info */}
            <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Product Name (Entire Row)</label>
                <input 
                    type="text" 
                    name="name" 
                    value={formData.name} 
                    onChange={handleChange}
                    disabled={isSaving}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-medium text-slate-800"
                    required 
                />
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-5">
                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Price (Entire Row)</label>
                    <div className="relative">
                        <span className="absolute left-3 top-2.5 text-slate-400 font-medium">₱</span>
                        <input 
                            type="number" 
                            step="0.01"
                            name="price" 
                            value={formData.price} 
                            onChange={handleChange}
                            disabled={isSaving}
                            className="w-full pl-7 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-medium text-slate-800"
                            required 
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Quantity (Slot {formData.slot})</label>
                    <input 
                        type="number" 
                        name="stock" 
                        value={formData.stock} 
                        onChange={handleChange}
                        disabled={isSaving}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-medium text-slate-800"
                        required 
                    />
                </div>

                <div className="col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Total Sold (Slot {formData.slot})</label>
                    <input 
                        type="number" 
                        name="sold" 
                        value={formData.sold} 
                        onChange={handleChange}
                        disabled={isSaving}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-medium text-slate-800"
                        required 
                    />
                </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100">
                <button 
                    type="button" 
                    onClick={onClose} 
                    disabled={isSaving}
                    className="px-5 py-2.5 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-800 transition-colors disabled:opacity-50"
                >
                    Cancel
                </button>
                <button 
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 disabled:shadow-none disabled:bg-indigo-400 transition-all flex items-center gap-2"
                >
                    {isSaving && (
                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    )}
                    {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
            </div>
        </form>
      </div>
    </div>
  );
};