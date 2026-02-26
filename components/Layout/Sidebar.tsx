import React from 'react';
import { Icon } from '../ui/Icon';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (value: boolean) => void;
  isMobile: boolean;
  currentView: string;
  onNavigate: (view: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen, isMobile, currentView, onNavigate }) => {
  const { logout } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', badge: 0 },
    { id: 'udhaar', label: 'Udhaar Entry', icon: 'book-open', badge: 0 },
    { id: 'item-search', label: 'Item Search', icon: 'search', badge: 0 },
    { id: 'payments', label: 'Payment Management', icon: 'indian-rupee', badge: 0 },
    { id: 'analytics', label: 'Analytics', icon: 'bar-chart-2', badge: 0 },
    { id: 'customers', label: 'Customers', icon: 'users', badge: 0 },
    { id: 'items', label: 'Item Management', icon: 'package', badge: 0 },
    { id: 'transactions', label: 'Transactions', icon: 'credit-card', badge: 0 },
    { id: 'messages', label: 'Messages', icon: 'message-square', badge: 3 },
    { id: 'settings', label: 'Settings', icon: 'settings', badge: 0 },
  ];

  const handleNavClick = (viewId: string) => {
    onNavigate(viewId);
    if (isMobile) setIsOpen(false);
  };

  const sidebarClasses = `
    fixed left-0 top-0 h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700 
    transition-all duration-300 z-30
    ${isOpen ? 'w-64' : 'w-20'}
    ${isMobile && !isOpen ? '-translate-x-full' : 'translate-x-0'}
  `;

  return (
    <>
      {/* Mobile Overlay */}
      {isMobile && isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 backdrop-blur-sm transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}
      
      <aside className={sidebarClasses}>
        <div className="flex items-center h-16 px-6 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3 overflow-hidden whitespace-nowrap">
            <div className="flex-shrink-0 w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold">L</div>
            <span className={`font-bold text-xl text-slate-800 dark:text-white transition-opacity duration-200 ${isOpen ? 'opacity-100' : 'opacity-0 w-0'}`}>
              Lumina
            </span>
          </div>
        </div>

        <nav className="p-4 space-y-2 mt-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`
                w-full flex items-center p-3 rounded-lg transition-all duration-200 group relative
                ${currentView === item.id 
                  ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400' 
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                }
              `}
              title={!isOpen ? item.label : undefined}
            >
              <Icon name={item.icon} size={20} className="flex-shrink-0" />
              
              <span className={`ml-3 font-medium transition-all duration-200 overflow-hidden whitespace-nowrap ${isOpen ? 'opacity-100 w-auto' : 'opacity-0 w-0'}`}>
                {item.label}
              </span>

              {item.badge > 0 && (
                <span className={`
                  absolute right-3 bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full
                  ${!isOpen ? 'top-2 right-2' : ''}
                `}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 w-full p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
           <button 
             onClick={logout}
             className="flex items-center w-full p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
           >
              <Icon name="log-out" size={20} />
              <span className={`ml-3 font-medium transition-all duration-200 overflow-hidden whitespace-nowrap ${isOpen ? 'opacity-100' : 'opacity-0 w-0'}`}>Log Out</span>
           </button>
        </div>
      </aside>
    </>
  );
};