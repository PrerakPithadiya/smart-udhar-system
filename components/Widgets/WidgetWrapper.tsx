import React from 'react';
import { Icon } from '../ui/Icon';

interface WidgetWrapperProps {
  title: string;
  children: React.ReactNode;
  onRefresh?: () => void;
  onClose?: () => void;
  className?: string;
  headerAction?: React.ReactNode;
}

export const WidgetWrapper: React.FC<WidgetWrapperProps> = ({
  title,
  children,
  onRefresh,
  onClose,
  className = '',
  headerAction,
}) => {
  return (
    <div className={`bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col transition-all duration-300 hover:shadow-md ${className}`}>
      <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
        <div className="flex items-center space-x-2">
          {headerAction}
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="p-1 text-slate-400 hover:text-primary-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
              title="Refresh"
            >
              <Icon name="refresh-cw" size={16} />
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
              title="Remove Widget"
            >
              <Icon name="x" size={16} />
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 p-4 overflow-hidden relative">
        {children}
      </div>
    </div>
  );
};