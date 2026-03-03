import React from 'react';
import { Coins, TrendingUp, AlertCircle } from 'lucide-react';
import { CostMetrics, ProjectStats } from '../utils/cost';

interface CostDashboardProps {
  estimatedCost: CostMetrics | null;
  actualCost: CostMetrics | null;
  projectStats: ProjectStats;
}

export const CostDashboard = React.memo(function CostDashboard({ estimatedCost, actualCost, projectStats }: CostDashboardProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 4 }).format(val);
  };

  const formatTokens = (val: number) => {
    return new Intl.NumberFormat('en-US').format(val);
  };

  const getDiffPercentage = (estimated: number, actual: number) => {
    if (estimated === 0) return 0;
    return ((actual - estimated) / estimated) * 100;
  };

  return (
    <div className="space-y-6">
      {/* Project Totals */}
      <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-medium">Total Project Cost</p>
            <p className="text-xl font-bold text-white">{formatCurrency(projectStats.totalCost)}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Total Requests: <span className="text-slate-300">{projectStats.requestCount}</span></p>
          <p className="text-xs text-slate-500">Total Tokens: <span className="text-slate-300">{formatTokens(projectStats.totalInputTokens + projectStats.totalOutputTokens)}</span></p>
        </div>
      </div>

      {/* Transaction Details */}
      {(estimatedCost || actualCost) && (
        <div className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden">
          <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-yellow-500" />
              Transaction Cost Details
            </h3>
            <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">Model: Gemini 2.5 Flash</span>
          </div>
          
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Estimation */}
            <div className={`space-y-3 ${actualCost ? 'opacity-60' : ''}`}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-300">Estimated Cost</p>
                <span className="text-xs text-slate-500">Pre-flight check</span>
              </div>
              
              {estimatedCost ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Input ({formatTokens(estimatedCost.inputTokens)} toks)</span>
                    <span className="text-slate-300">{formatCurrency(estimatedCost.inputCost)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Output ({formatTokens(estimatedCost.outputTokens)} toks)</span>
                    <span className="text-slate-300">{formatCurrency(estimatedCost.outputCost)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-800 flex justify-between text-sm font-bold">
                    <span className="text-slate-400">Total Est.</span>
                    <span className="text-yellow-500">{formatCurrency(estimatedCost.totalCost)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 italic">Waiting for input...</p>
              )}
            </div>

            {/* Actuals */}
            <div className="space-y-3 relative">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-300">Actual Charge</p>
                {actualCost && estimatedCost && (
                  <span className={`text-xs px-1.5 py-0.5 rounded ${
                    getDiffPercentage(estimatedCost.totalCost, actualCost.totalCost) > 0 
                      ? 'bg-red-500/20 text-red-400' 
                      : 'bg-green-500/20 text-green-400'
                  }`}>
                    {getDiffPercentage(estimatedCost.totalCost, actualCost.totalCost) > 0 ? '+' : ''}
                    {getDiffPercentage(estimatedCost.totalCost, actualCost.totalCost).toFixed(1)}%
                  </span>
                )}
              </div>

              {actualCost ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Input ({formatTokens(actualCost.inputTokens)} toks)</span>
                    <span className="text-slate-300">{formatCurrency(actualCost.inputCost)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Output ({formatTokens(actualCost.outputTokens)} toks)</span>
                    <span className="text-slate-300">{formatCurrency(actualCost.outputCost)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-800 flex justify-between text-sm font-bold">
                    <span className="text-slate-400">Total Paid</span>
                    <span className="text-green-400">{formatCurrency(actualCost.totalCost)}</span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-20 text-slate-600 text-xs border border-dashed border-slate-800 rounded-lg">
                  <AlertCircle className="w-4 h-4 mb-1 opacity-50" />
                  Waiting for generation...
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
