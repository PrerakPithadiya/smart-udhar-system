import React, { createContext, useContext, useState, useCallback } from 'react';
import { ToastMessage } from '../types';
import { Icon } from '../components/ui/Icon';

interface ToastContextType {
  addToast: (message: string, type: ToastMessage['type']) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((message: string, type: ToastMessage['type']) => {
    const id = Math.random().toString(36).substring(7);
    setToasts((prev) => [...prev, { id, message, type }]);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
      removeToast(id);
    }, 3000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      
      {/* Toast Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`
              pointer-events-auto flex items-center p-4 rounded-lg shadow-lg border-l-4 min-w-[300px] animate-slide-in
              ${toast.type === 'success' ? 'bg-white border-emerald-500 text-slate-800' : ''}
              ${toast.type === 'error' ? 'bg-white border-red-500 text-slate-800' : ''}
              ${toast.type === 'warning' ? 'bg-white border-amber-500 text-slate-800' : ''}
              ${toast.type === 'info' ? 'bg-white border-blue-500 text-slate-800' : ''}
              dark:bg-slate-800 dark:text-white
            `}
          >
            <div className={`mr-3 
              ${toast.type === 'success' ? 'text-emerald-500' : ''}
              ${toast.type === 'error' ? 'text-red-500' : ''}
              ${toast.type === 'warning' ? 'text-amber-500' : ''}
              ${toast.type === 'info' ? 'text-blue-500' : ''}
            `}>
              {toast.type === 'success' && <Icon name="check-circle" size={20} />}
              {toast.type === 'error' && <Icon name="alert-circle" size={20} />}
              {toast.type === 'warning' && <Icon name="alert-triangle" size={20} />}
              {toast.type === 'info' && <Icon name="info" size={20} />}
            </div>
            <p className="font-medium text-sm">{toast.message}</p>
            <button 
              onClick={() => removeToast(toast.id)}
              className="ml-auto text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <Icon name="x" size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};