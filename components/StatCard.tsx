
import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  colorClass?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon, trend, colorClass = "bg-white" }) => {
  return (
    <div className={`${colorClass} rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] border border-slate-100 p-5 flex items-start justify-between transition-all hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] hover:border-slate-200`}>
      <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1.5">{title}</p>
        <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{value}</h3>
        {trend && <p className="text-[10px] uppercase font-bold text-emerald-600 mt-2 bg-emerald-50 px-2 py-0.5 rounded-full inline-block">{trend}</p>}
      </div>
      <div className="p-3 bg-slate-50 rounded-lg text-slate-600 text-opacity-80">
        {icon}
      </div>
    </div>
  );
};
