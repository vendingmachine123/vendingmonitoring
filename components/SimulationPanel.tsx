import React from 'react';
import { Product } from '../types';

interface SimulationPanelProps {
  products: Product[];
  onDispense: (id: string) => void;
}

export const SimulationPanel: React.FC<SimulationPanelProps> = ({ products, onDispense }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {products.map(p => (
          <button
            key={p.id}
            onClick={() => onDispense(p.id)}
            disabled={p.stock === 0}
            className={`
              relative px-3 py-3 rounded-lg text-sm font-medium transition-all
              flex flex-col items-center justify-center gap-1 border
              ${p.stock > 0 
                ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 shadow-sm' 
                : 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed'}
            `}
          >
            <span className="font-mono text-xs font-bold">{p.slot}</span>
            <span className="text-[10px] truncate w-full text-center">{p.name}</span>
            {p.stock === 0 && <span className="text-[10px] font-bold text-red-500 absolute top-1 right-1">EMPTY</span>}
          </button>
        ))}
      </div>
    </div>
  );
};