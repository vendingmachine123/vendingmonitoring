
import React, { useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { SalesLog } from '../types';

interface SalesChartProps {
  logs: SalesLog[];
}

type TimeRange = 'daily' | 'weekly' | 'monthly' | 'yearly';

interface ChartDataPoint {
  time: string;
  amount: number;
  count: number;
  sortKey: number;
}

export const SalesChart: React.FC<SalesChartProps> = ({ logs }) => {
  const [range, setRange] = useState<TimeRange>('daily');

  const chartData = useMemo(() => {
    if (logs.length === 0) return [];

    const now = new Date();
    let filteredLogs = logs;
    let formatKey: (date: Date) => { label: string; sort: number };
    
    // 1. Filter Logs based on Range
    if (range === 'daily') {
        const startOfDay = new Date(now.setHours(0,0,0,0));
        filteredLogs = logs.filter(l => l.timestamp >= startOfDay.getTime());
        formatKey = (date) => ({ 
            label: `${date.getHours()}:00`, 
            sort: date.getHours() 
        });
    } else if (range === 'weekly') {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        filteredLogs = logs.filter(l => l.timestamp >= sevenDaysAgo.getTime());
        formatKey = (date) => {
            const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            return { 
                label: days[date.getDay()], 
                sort: date.getTime() 
            };
        };
    } else if (range === 'monthly') {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        filteredLogs = logs.filter(l => l.timestamp >= firstDay.getTime());
        formatKey = (date) => ({
            label: `${date.getDate()}`,
            sort: date.getDate()
        });
    } else { // yearly
        const firstDayYear = new Date(now.getFullYear(), 0, 1);
        filteredLogs = logs.filter(l => l.timestamp >= firstDayYear.getTime());
        formatKey = (date) => {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            return {
                label: months[date.getMonth()],
                sort: date.getMonth()
            };
        };
    }

    // 2. Aggregate Data
    const grouped = filteredLogs.reduce((acc, log) => {
      const date = new Date(log.timestamp);
      const { label, sort } = formatKey(date);
      
      if (!acc[label]) {
        acc[label] = { time: label, amount: 0, count: 0, sortKey: sort };
      }
      acc[label].amount += log.price;
      acc[label].count += 1;
      return acc;
    }, {} as Record<string, ChartDataPoint>);

    // 3. Fill in gaps (Optional, improved for visual continuity)
    // For simplicity in this demo, we just return sorted values.
    // In a production app, you'd fill missing hours/days with 0.

    return Object.values(grouped).sort((a: ChartDataPoint, b: ChartDataPoint) => a.sortKey - b.sortKey);
  }, [logs, range]);

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Sales Analytics</h3>
            <p className="text-sm text-slate-500">Revenue trends over time</p>
          </div>
          
          <div className="bg-slate-100 p-1 rounded-lg flex">
             {(['daily', 'weekly', 'monthly', 'yearly'] as TimeRange[]).map((t) => (
                 <button
                    key={t}
                    onClick={() => setRange(t)}
                    className={`
                        px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-md transition-all
                        ${range === t 
                            ? 'bg-white text-indigo-600 shadow-sm' 
                            : 'text-slate-500 hover:text-slate-700'}
                    `}
                 >
                    {t}
                 </button>
             ))}
          </div>
      </div>

      {chartData.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          No sales data available for this period
        </div>
      ) : (
        <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
                <defs>
                <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis 
                    dataKey="time" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} 
                    dy={10}
                />
                <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} 
                    tickFormatter={(value) => `₱${value}`}
                />
                <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    cursor={{ stroke: '#6366f1', strokeWidth: 1, strokeDasharray: '4 4' }}
                />
                <Area 
                    type="monotone" 
                    dataKey="amount" 
                    stroke="#4f46e5" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorAmount)" 
                    activeDot={{ r: 6, strokeWidth: 0, fill: '#4f46e5' }}
                />
            </AreaChart>
            </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
