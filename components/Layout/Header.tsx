import React, { useState, useEffect, useMemo } from 'react';
import { Icon } from '../ui/Icon';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { Theme } from '../../types';

interface HeaderProps {
  toggleSidebar: () => void;
  onNavigate?: (view: string, search?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ toggleSidebar, onNavigate }) => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { transactions } = useData();
  
  const [showNotifications, setShowNotifications] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('lumina_read_notifications');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });

  const notifications = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const alerts = transactions
      .filter(t => t.status === 'Unpaid')
      .map(t => {
        const dueDate = new Date(t.dueDate);
        dueDate.setHours(0, 0, 0, 0);
        
        const diffTime = dueDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays < 0) {
          return {
            id: `notif-${t.id}`,
            transactionId: t.id,
            billNumber: t.billNumber,
            type: 'overdue',
            title: 'Payment Overdue',
            message: `Bill #${t.billNumber} for ${t.customerName} is overdue.`,
            amount: t.amount,
            date: t.dueDate,
          };
        } else if (diffDays === 0) {
          return {
            id: `notif-${t.id}`,
            transactionId: t.id,
            billNumber: t.billNumber,
            type: 'due_today',
            title: 'Payment Due Today',
            message: `Bill #${t.billNumber} for ${t.customerName} is due today.`,
            amount: t.amount,
            date: t.dueDate,
          };
        }
        return null;
      })
      .filter(n => n !== null)
      .filter(n => !readNotificationIds.has(n!.id));

    return alerts as any[];
  }, [transactions, readNotificationIds]);

  useEffect(() => {
    localStorage.setItem('lumina_read_notifications', JSON.stringify(Array.from(readNotificationIds)));
  }, [readNotificationIds]);

  const handleDismiss = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setReadNotificationIds(prev => new Set(prev).add(id));
  };

  const handleClearAll = () => {
    const newSet = new Set(readNotificationIds);
    notifications.forEach(n => newSet.add(n.id));
    setReadNotificationIds(newSet);
  };

  const handleNotificationClick = (billNumber: string) => {
    if (onNavigate) {
      onNavigate('udhaar', billNumber);
      setShowNotifications(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-4 sm:px-6 transition-colors">
      <div className="flex items-center">
        <button
          onClick={toggleSidebar}
          className="p-2 mr-4 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <Icon name="menu" size={24} />
        </button>

        <div className="hidden md:flex items-center relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Icon name="search" size={18} />
          </div>
          <input
            type="text"
            placeholder="Search..."
            className="pl-10 pr-4 py-2 w-64 bg-slate-100 dark:bg-slate-800 border-none rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-slate-200 transition-all"
          />
        </div>
      </div>

      <div className="flex items-center space-x-2 sm:space-x-4">
        <button
          onClick={toggleTheme}
          className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          aria-label="Toggle Theme"
        >
          {theme === Theme.DARK ? <Icon name="sun" size={20} /> : <Icon name="moon" size={20} />}
        </button>

        {/* Improved Notification Bell Layout: Side-by-Side */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all duration-200 border ${
              notifications.length > 0 
                ? 'bg-red-50 text-red-600 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/30' 
                : 'bg-slate-100 text-slate-500 border-transparent dark:bg-slate-800 dark:text-slate-400'
            } hover:scale-105 active:scale-95 shadow-sm`}
          >
            <Icon name="bell" size={18} className={notifications.length > 0 ? 'animate-pulse' : ''} />
            <span className="text-sm font-black tracking-tight">{notifications.length}</span>
          </button>
          
          {showNotifications && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setShowNotifications(false)} />
              <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 py-2 animate-fade-in origin-top-right z-40 max-h-[80vh] flex flex-col">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800">
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 uppercase tracking-widest text-[10px]">Pending Alerts</h3>
                  {notifications.length > 0 && (
                    <button onClick={handleClearAll} className="text-[10px] font-black uppercase text-primary-600 hover:text-primary-700 bg-primary-50 dark:bg-primary-900/20 px-2 py-1 rounded">
                      Clear All
                    </button>
                  )}
                </div>
                
                <div className="overflow-y-auto flex-1 custom-scrollbar">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div 
                        key={notif.id} 
                        onClick={() => handleNotificationClick(notif.billNumber)}
                        className={`px-4 py-3 border-b border-slate-50 dark:border-slate-700/50 last:border-0 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors relative group
                          ${notif.type === 'overdue' ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-amber-500'}
                        `}
                      >
                        <div className="flex items-start gap-3 pr-6">
                          <div className="flex-1">
                            <p className={`text-sm font-bold ${notif.type === 'overdue' ? 'text-red-700 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'}`}>
                              {notif.title}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed">
                              {notif.message}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                               <span className="text-xs font-black text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                                 ₹ {notif.amount.toLocaleString('en-IN')}
                               </span>
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={(e) => handleDismiss(e, notif.id)}
                          className="absolute top-2 right-2 text-slate-300 hover:text-red-500 p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Icon name="x" size={14} />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="py-12 px-6 text-center flex flex-col items-center text-slate-400">
                       <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-full mb-3">
                          <Icon name="bell-off" size={24} />
                       </div>
                       <p className="text-sm font-medium">All caught up!</p>
                       <p className="text-xs mt-1">No pending alerts.</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div 
          onClick={() => onNavigate?.('profile')}
          className="flex items-center space-x-3 border-l border-slate-200 dark:border-slate-700 pl-4 cursor-pointer group"
        >
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100 group-hover:text-primary-600 transition-colors">{user?.name || 'User'}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 uppercase">{user?.role || 'Admin'}</p>
          </div>
          <img
            src={user?.avatar || "https://api.dicebear.com/7.x/initials/svg?seed=User"}
            alt="User Avatar"
            className="w-9 h-9 rounded-full ring-2 ring-white dark:ring-slate-800 group-hover:ring-primary-400 transition-all object-cover"
          />
        </div>
      </div>
    </header>
  );
};