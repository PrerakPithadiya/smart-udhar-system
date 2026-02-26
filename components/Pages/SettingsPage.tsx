import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { Icon } from '../ui/Icon';
import { Theme } from '../../types';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState<'profile' | 'business' | 'preferences'>('business');
  const [isLoading, setIsLoading] = useState(false);

  // Business Settings State
  const [businessData, setBusinessData] = useState({
    companyName: user?.businessName || '',
    address: '',
    gstin: '',
    email: user?.email || '',
    phone: user?.mobile || '',
    terms: '1. Goods once sold will not be taken back.\n2. Interest @ 24% p.a. will be charged if unpaid by due date.',
    currency: 'INR'
  });

  // Profile Settings State
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || 'Admin'
  });

  // Notification Preferences
  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    overdueReminders: true,
    weeklyReport: false,
    marketing: false
  });

  // Load persistence
  useEffect(() => {
    if (!user) return;

    const loadSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('user_settings')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) throw error;

        if (data?.business) {
          setBusinessData(prev => ({ ...prev, ...data.business }));
        } else {
          // Initialize with user defaults if no saved settings
          setBusinessData(prev => ({
            ...prev,
            companyName: user.businessName || '',
            email: user.email || '',
            phone: user.mobile || ''
          }));
        }

        if (data?.notifications) {
          setNotifications(prev => ({ ...prev, ...data.notifications }));
        }
      } catch (err) {
        // Fallback to user defaults
        setBusinessData(prev => ({
          ...prev,
          companyName: user.businessName || '',
          email: user.email || '',
          phone: user.mobile || ''
        }));
      }
    };

    loadSettings();
  }, [user]);

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsLoading(true);

    try {
      const { error } = await supabase
        .from('user_settings')
        .upsert({
          user_id: user.id,
          business: businessData,
          notifications,
          theme
        });

      if (error) throw error;
      addToast('Business settings saved successfully.', 'success');
    } catch (err) {
      addToast('Failed to save business settings.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (!user) throw new Error('No user');
      const { error } = await supabase
        .from('users')
        .update({
          name: profileData.name,
          email: profileData.email
        })
        .eq('id', user.id);

      if (error) throw error;
      addToast('Profile updated successfully.', 'success');
    } catch (err) {
      addToast('Failed to update profile.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const tabs = [
    { id: 'business', label: 'Business Profile', icon: 'briefcase' },
    { id: 'profile', label: 'My Account', icon: 'user' },
    { id: 'preferences', label: 'App Preferences', icon: 'settings' },
  ] as const;

  return (
    <div className="animate-fade-in p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Manage your account and application preferences</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Tabs */}
        <div className="w-full lg:w-64 flex-shrink-0 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activeTab === tab.id
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 shadow-sm ring-1 ring-primary-200 dark:ring-primary-800'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon name={tab.icon} size={18} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6 lg:p-8 min-h-[500px]">
          
          {/* Business Settings */}
          {activeTab === 'business' && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-slate-100 dark:border-slate-700 pb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Business Information</h2>
                <p className="text-sm text-slate-500">These details will appear on your invoices and reports.</p>
              </div>

              <form onSubmit={handleSaveBusiness} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Company Name</label>
                    <input 
                      type="text" 
                      required
                      value={businessData.companyName}
                      onChange={e => setBusinessData({...businessData, companyName: e.target.value})}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">GSTIN / Tax ID</label>
                    <input 
                      type="text" 
                      value={businessData.gstin}
                      onChange={e => setBusinessData({...businessData, gstin: e.target.value})}
                      placeholder="e.g. 27ABCDE1234F1Z5"
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Contact Email</label>
                    <input 
                      type="email" 
                      value={businessData.email}
                      onChange={e => setBusinessData({...businessData, email: e.target.value})}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Contact Phone</label>
                    <input 
                      type="text" 
                      value={businessData.phone}
                      onChange={e => setBusinessData({...businessData, phone: e.target.value})}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none dark:text-white"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Address</label>
                    <textarea 
                      rows={3}
                      value={businessData.address}
                      onChange={e => setBusinessData({...businessData, address: e.target.value})}
                      placeholder="Enter full business address..."
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none dark:text-white resize-none"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Invoice Terms & Conditions</label>
                    <textarea 
                      rows={3}
                      value={businessData.terms}
                      onChange={e => setBusinessData({...businessData, terms: e.target.value})}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none dark:text-white resize-none text-sm"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end border-t border-slate-100 dark:border-slate-700">
                  <button 
                    type="submit" 
                    disabled={isLoading}
                    className="flex items-center gap-2 px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors shadow-sm disabled:opacity-70"
                  >
                    {isLoading && <Icon name="loader-2" className="animate-spin" size={18} />}
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Profile Settings */}
          {activeTab === 'profile' && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-slate-100 dark:border-slate-700 pb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Account Information</h2>
                <p className="text-sm text-slate-500">Manage your personal details and login credentials.</p>
              </div>

              <div className="flex items-center gap-6 mb-8">
                <div className="relative">
                  <img 
                    src={user?.avatar || "https://picsum.photos/100/100"} 
                    alt="Profile" 
                    className="w-24 h-24 rounded-full border-4 border-slate-100 dark:border-slate-700 object-cover" 
                  />
                  <button className="absolute bottom-0 right-0 p-2 bg-primary-600 text-white rounded-full hover:bg-primary-700 shadow-lg border-2 border-white dark:border-slate-800">
                    <Icon name="camera" size={14} />
                  </button>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{user?.name}</h3>
                  <p className="text-slate-500 text-sm">{user?.email}</p>
                  <span className="inline-block mt-2 px-3 py-1 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-xs font-bold uppercase tracking-wider">
                    {user?.role}
                  </span>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Full Name</label>
                    <input 
                      type="text" 
                      value={profileData.name}
                      onChange={e => setProfileData({...profileData, name: e.target.value})}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Email Address</label>
                    <input 
                      type="email" 
                      value={profileData.email}
                      onChange={e => setProfileData({...profileData, email: e.target.value})}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none dark:text-white"
                    />
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 dark:border-slate-700">
                  <h3 className="text-md font-bold text-slate-900 dark:text-white mb-4">Change Password</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">New Password</label>
                      <input 
                        type="password" 
                        placeholder="••••••••"
                        className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none dark:text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Confirm Password</label>
                      <input 
                        type="password" 
                        placeholder="••••••••"
                        className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex justify-end border-t border-slate-100 dark:border-slate-700">
                  <button 
                    type="submit" 
                    disabled={isLoading}
                    className="flex items-center gap-2 px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors shadow-sm disabled:opacity-70"
                  >
                    {isLoading && <Icon name="loader-2" className="animate-spin" size={18} />}
                    Update Profile
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Preferences */}
          {activeTab === 'preferences' && (
            <div className="space-y-8 animate-fade-in">
              <div className="border-b border-slate-100 dark:border-slate-700 pb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">App Preferences</h2>
                <p className="text-sm text-slate-500">Customize your experience and notifications.</p>
              </div>

              {/* Theme Settings */}
              <div className="space-y-4">
                <h3 className="text-md font-bold text-slate-800 dark:text-slate-200">Appearance</h3>
                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-600">
                      {theme === Theme.DARK ? <Icon name="moon" size={20} /> : <Icon name="sun" size={20} />}
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">Dark Mode</p>
                      <p className="text-xs text-slate-500">Toggle application visual theme</p>
                    </div>
                  </div>
                  <button 
                    onClick={toggleTheme}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${theme === Theme.DARK ? 'bg-primary-600' : 'bg-slate-300'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${theme === Theme.DARK ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
              </div>

              {/* Notifications */}
              <div className="space-y-4">
                <h3 className="text-md font-bold text-slate-800 dark:text-slate-200">Notifications</h3>
                <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">Overdue Reminders</p>
                      <p className="text-xs text-slate-500">Get notified when customer bills are overdue</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={notifications.overdueReminders}
                      onChange={() => setNotifications({...notifications, overdueReminders: !notifications.overdueReminders})}
                      className="h-5 w-5 text-primary-600 rounded focus:ring-primary-500 cursor-pointer"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">Email Alerts</p>
                      <p className="text-xs text-slate-500">Receive daily summary via email</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={notifications.emailAlerts}
                      onChange={() => setNotifications({...notifications, emailAlerts: !notifications.emailAlerts})}
                      className="h-5 w-5 text-primary-600 rounded focus:ring-primary-500 cursor-pointer"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">Weekly Report</p>
                      <p className="text-xs text-slate-500">Automated weekly performance PDF</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={notifications.weeklyReport}
                      onChange={() => setNotifications({...notifications, weeklyReport: !notifications.weeklyReport})}
                      className="h-5 w-5 text-primary-600 rounded focus:ring-primary-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Data Management */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-700">
                 <h3 className="text-md font-bold text-slate-800 dark:text-slate-200 mb-4">Data Management</h3>
                 <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                    <Icon name="download" size={16} /> Export All Data
                 </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};