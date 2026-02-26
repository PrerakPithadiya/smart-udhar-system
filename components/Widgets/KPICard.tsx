import React from 'react';
import { Metric } from '../../types';
import { Icon } from '../ui/Icon';

interface KPICardProps {
  metric: Metric & { color?: string };
}

export const KPICard: React.FC<KPICardProps> = ({ metric }) => {
  const isPositive = metric.trendDirection === 'up';
  const isNeutral = metric.trendDirection === 'neutral';
  
  // Dynamic color classes based on trend
  const trendColor = isNeutral
    ? 'text-slate-500'
    : isPositive
    ? 'text-emerald-500'
    : 'text-rose-500';

  const TrendIcon = isNeutral ? 'minus' : isPositive ? 'trending-up' : 'trending-down';

  // Left accent border color mapping
  const borderColor = 
    metric.color === 'emerald' ? 'bg-emerald-500' : 
    metric.color === 'rose' ? 'bg-rose-500' : 
    metric.color === 'amber' ? 'bg-amber-500' : 'bg-primary-500';

  return (
    <div className="relative h-full bg-[#1e293b] dark:bg-slate-800/40 rounded-xl shadow-sm border border-slate-700/50 flex flex-col justify-between p-6 overflow-hidden hover:shadow-lg transition-all duration-300">
      {/* Visual Accent Strip */}
      <div className={`absolute top-0 left-0 bottom-0 w-1 ${borderColor}`} />
      
      {/* Top Row: Icon and Trend */}
      <div className="flex items-start justify-between">
        <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center text-primary-400 border border-slate-600/50">
          <Icon name={metric.icon} size={20} />
        </div>
        <div className={`flex items-center space-x-1 text-xs font-bold ${trendColor}`}>
          <Icon name={TrendIcon} size={14} />
          <span>{isNeutral ? '' : (isPositive ? '↑' : '↓')} {Math.abs(metric.trend)}%</span>
        </div>
      </div>

      {/* Metric Content */}
      <div className="mt-4">
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{metric.label}</p>
        <h3 className="text-2xl font-black text-white tracking-tight">{metric.value}</h3>
      </div>
    </div>
  );
};