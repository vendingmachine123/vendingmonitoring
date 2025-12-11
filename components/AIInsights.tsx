import React, { useState } from 'react';
import { generateInventoryInsights } from '../services/geminiService';
import { Product, SalesLog } from '../types';
import Markdown from 'react-markdown';

interface AIInsightsProps {
  products: Product[];
  logs: SalesLog[];
}

export const AIInsights: React.FC<AIInsightsProps> = ({ products, logs }) => {
  const [insight, setInsight] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    const result = await generateInventoryInsights(products, logs);
    setInsight(result);
    setLoading(false);
  };

  return (
    <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-xl shadow-lg p-6 text-white overflow-hidden relative">
      {/* Decorative background shapes */}
      <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-white opacity-10 rounded-full blur-2xl pointer-events-none"></div>
      
      <div className="relative z-10">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Gemini Inventory Intelligence
          </h3>
          <button
            onClick={handleGenerate}
            disabled={loading}
            className={`
              px-4 py-2 rounded-lg text-sm font-semibold transition-all
              ${loading 
                ? 'bg-white/20 cursor-wait' 
                : 'bg-white text-indigo-600 hover:bg-indigo-50 shadow-md'}
            `}
          >
            {loading ? 'Analyzing...' : 'Refresh Insights'}
          </button>
        </div>

        <div className="min-h-[120px] bg-white/10 rounded-lg p-4 backdrop-blur-sm border border-white/10">
          {insight ? (
             <div className="prose prose-invert prose-sm max-w-none">
                <Markdown>{insight}</Markdown>
             </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-indigo-100 opacity-80 py-4">
              <svg className="w-8 h-8 mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <p className="text-sm">Click "Refresh Insights" to let Gemini analyze your sales data.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
