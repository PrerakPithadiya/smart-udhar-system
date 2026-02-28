import React, { useState, useEffect, useMemo } from 'react';
import { Customer, UdhaarTransaction, PaymentTransaction } from '../../types';
import { useData } from '../../context/DataContext';
import { Icon } from '../ui/Icon';
import { useToast } from '../../context/ToastContext';

const HighlightedText: React.FC<{ text: string; highlight: string }> = ({ text, highlight }) => {
  if (!highlight.trim()) {
    return <span>{text}</span>;
  }
  const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
  return (
    <span>
      {parts.map((part, i) => 
        part.toLowerCase() === highlight.toLowerCase() ? (
          <mark key={i} className="bg-yellow-200 text-slate-900 rounded-sm px-0.5">{part}</mark>
        ) : (
          part
        )
      )}
    </span>
  );
};

interface CustomerManagementProps {
  onDeepLink?: (view: string, search: string) => void;
}

export const CustomerManagement: React.FC<CustomerManagementProps> = ({ onDeepLink }) => {
  const { addToast } = useToast();
  const { customers, transactions, payments, addCustomer, updateCustomer, deleteCustomer, loading } = useData();
  
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'view' | 'edit' | 'add'>('view');
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState<Partial<Customer>>({});
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const filteredCustomers = useMemo(() => {
    // Don't filter if still loading initial data
    if (loading && customers.length === 0) return [];
    
    return customers.filter(customer => {
      const matchesStatus = filterStatus === 'all' || customer.status === filterStatus;
      const matchesSearch = customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            customer.id.includes(searchQuery);
      return matchesStatus && matchesSearch;
    });
  }, [customers, filterStatus, searchQuery, loading]);

  const totalPages = Math.ceil(filteredCustomers.length / pageSize);
  const paginatedCustomers = filteredCustomers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date);
  };

  const toggleSelectAll = () => {
    if (selectedCustomerIds.size === paginatedCustomers.length) {
      setSelectedCustomerIds(new Set());
    } else {
      setSelectedCustomerIds(new Set(paginatedCustomers.map(c => c.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedCustomerIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedCustomerIds(newSet);
  };

  const openViewModal = (customer: Customer) => {
    setCurrentCustomer(customer);
    setModalMode('view');
    setIsModalOpen(true);
  };

  const openEditModal = (customer: Customer) => {
    setCurrentCustomer(customer);
    setFormData({ ...customer });
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const openAddModal = () => {
    setCurrentCustomer(null);
    setFormData({ status: 'active' });
    setModalMode('add');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (modalMode === 'edit' && currentCustomer) {
        await updateCustomer({ ...currentCustomer, ...formData } as Customer);
        setIsModalOpen(false);
        addToast('Customer profile updated.', 'success');
      } else if (modalMode === 'add') {
        const newCustomer: Customer = {
          id: `tmp_${Math.random().toString(36).substr(2, 9)}`,
          name: formData.name || '',
          email: formData.email || '',
          mobile: formData.mobile || '',
          address: formData.address || '',
          balance: 0,
          status: 'active',
          lastActivity: new Date().toISOString(),
          joinDate: new Date().toISOString(),
          ...formData
        } as Customer;

        await addCustomer(newCustomer);
        setIsModalOpen(false);
        addToast('Customer created.', 'success');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsLoading(true);
    try {
      if (customerToDelete) {
        await deleteCustomer(customerToDelete.id);
        setCustomerToDelete(null);
      } else {
        await Promise.all(Array.from(selectedCustomerIds).map(id => deleteCustomer(id)));
        setSelectedCustomerIds(new Set());
      }
      setIsDeleteOpen(false);
      addToast('Deletion successful.', 'success');
    } finally {
      setIsLoading(false);
    }
  };

  // CSV import helpers
  const parseCSVLine = (line: string): string[] => {
    const out: string[] = [];
    let i = 0;
    while (i < line.length) {
      if (line[i] === '"') {
        i++;
        let field = '';
        while (i < line.length && line[i] !== '"') {
          field += line[i];
          i++;
        }
        if (line[i] === '"') i++;
        out.push(field.trim());
        if (line[i] === ',') i++;
      } else {
        let field = '';
        while (i < line.length && line[i] !== ',') {
          field += line[i];
          i++;
        }
        out.push(field.trim());
        if (line[i] === ',') i++;
      }
    }
    return out;
  };

  const handleImportCustomers = async (file: File) => {
    if (!file || !file.name.toLowerCase().endsWith('.csv')) {
      addToast('Please select a valid CSV file.', 'error');
      return;
    }
    setIsImporting(true);
    let imported = 0;
    let failed = 0;

    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter(l => l.trim());
      if (lines.length < 2) {
        addToast('CSV has no data rows.', 'warning');
        return;
      }

      const headerRow = parseCSVLine(lines[0]);
      const norm = (s: string) => s.toLowerCase().replace(/\s/g, '');
      const idxFor = (...names: string[]) => {
        const normNames = names.map(norm);
        return headerRow.findIndex(h => normNames.includes(norm(h)));
      };

      const idxName = idxFor('Name', 'CustomerName', 'Customer');
      const idxEmail = idxFor('Email');
      const idxMobile = idxFor('Mobile', 'Phone', 'MobileNumber');
      const idxBalance = idxFor('Balance');
      const idxStatus = idxFor('Status');
      const idxJoinDate = idxFor('JoinDate', 'Join Date');
      const idxAddress = idxFor('Address');
      const idxNotes = idxFor('Notes', 'Remarks');

      if (idxName === -1 || idxMobile === -1) {
        addToast('CSV must have at least Name and Mobile columns.', 'error');
        return;
      }

      const todayIso = new Date().toISOString().split('T')[0];

      for (let r = 1; r < lines.length; r++) {
        const row = parseCSVLine(lines[r]);
        if (row.length === 0) continue;
        const get = (idx: number) => (idx >= 0 && row[idx] !== undefined ? row[idx].trim() : '');

        const name = get(idxName);
        const email = get(idxEmail);
        const mobile = get(idxMobile);
        const balanceStr = get(idxBalance);
        const statusRaw = (get(idxStatus) || 'active').toLowerCase();
        const joinDateStr = get(idxJoinDate) || todayIso;
        const address = get(idxAddress);
        const notes = get(idxNotes);

        if (!name || !mobile) {
          failed++;
          continue;
        }

        // Skip if a customer with same mobile already exists
        const exists = customers.find(c => c.mobile === mobile);
        if (exists) {
          failed++;
          continue;
        }

        const balance = balanceStr ? Number(balanceStr) : 0;
        const status: 'active' | 'inactive' =
          statusRaw === 'inactive' ? 'inactive' : 'active';

        const joinDateIso = new Date(joinDateStr).toISOString();

        const newCustomer: Customer = {
          id: '',
          name,
          email,
          mobile,
          balance: Number.isNaN(balance) ? 0 : balance,
          status,
          lastActivity: joinDateIso,
          address: address || undefined,
          notes: notes || undefined,
          joinDate: joinDateIso,
        };

        try {
          await addCustomer(newCustomer);
          imported++;
        } catch {
          failed++;
        }
      }

      if (imported > 0) {
        addToast(
          `Imported ${imported} customers from CSV${
            failed ? ` (${failed} rows skipped)` : ''
          }.`,
          'success',
        );
      } else {
        addToast('No customers were imported from CSV.', 'warning');
      }
    } catch {
      addToast('Failed to read or process the CSV file.', 'error');
    } finally {
      setIsImporting(false);
    }
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleImportCustomers(file);
    }
    e.target.value = '';
  };

  return (
    <div className="animate-fade-in p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin mb-4"></div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading customers...</p>
          </div>
        </div>
      ) : (
        <>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white uppercase tracking-wider">Customers</h1>
          <p className="text-slate-500 text-sm mt-1">Manage relationships and credit history</p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {selectedCustomerIds.size > 0 && (
            <button onClick={() => setIsDeleteOpen(true)} className="flex items-center space-x-2 px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-rose-500/20">
              <Icon name="trash-2" size={16} />
              <span>Delete ({selectedCustomerIds.size})</span>
            </button>
          )}
          <label className="flex items-center space-x-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm cursor-pointer">
            {isImporting ? (
              <Icon name="loader-2" className="animate-spin" size={16} />
            ) : (
              <Icon name="upload" size={16} />
            )}
            <span>Import CSV</span>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleImportFileChange}
              disabled={isImporting}
            />
          </label>
          <button onClick={openAddModal} className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-xl text-sm font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-500/20 uppercase tracking-widest">
            <Icon name="plus" size={16} />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto no-scrollbar pb-1">
          {(['all', 'active', 'inactive'] as const).map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                filterStatus === status 
                ? 'bg-slate-900 border-slate-900 text-white dark:bg-white dark:text-slate-900' 
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-96">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
             <Icon name="search" size={18} />
          </div>
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or ID..."
            className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 py-2.5 pl-10 pr-10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white shadow-sm"
          />
        </div>
      </div>

      {/* Modernized Table - No Harsh White Borders */}
      <div className="bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-200/50 dark:shadow-none overflow-hidden flex flex-col min-h-[500px]">
        <div className="overflow-x-auto flex-1 bg-white dark:bg-slate-800">
          <table className="w-full min-w-[1000px] text-left border-collapse table-auto">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-[10px] uppercase font-black text-slate-400 dark:text-slate-500 tracking-widest border-b border-slate-100 dark:border-slate-700">
              <tr>
                <th className="px-6 py-4 w-12"><input type="checkbox" checked={selectedCustomerIds.size === paginatedCustomers.length && paginatedCustomers.length > 0} onChange={toggleSelectAll} className="rounded border-slate-300 text-primary-600 w-4 h-4 cursor-pointer" /></th>
                <th className="px-6 py-4">Customer Info</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4 text-right">Balance</th>
                <th className="px-6 py-4 text-center">Status</th>
                <th className="px-6 py-4">Last Activity</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {!loading && paginatedCustomers.length > 0 ? (
                paginatedCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/20 transition-colors group">
                    <td className="px-6 py-4"><input type="checkbox" checked={selectedCustomerIds.has(customer.id)} onChange={() => toggleSelect(customer.id)} className="rounded border-slate-300 w-4 h-4 cursor-pointer" /></td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center font-black">
                           {customer.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white text-sm"><HighlightedText text={customer.name} highlight={searchQuery} /></div>
                          <div className="text-[10px] text-slate-400 font-mono">ID: {customer.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300">{customer.mobile}</div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[150px]">{customer.email}</div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {/* Visual Balance Styling: Rose for owed, Emerald for settled */}
                      <span className={`text-sm font-black px-3 py-1 rounded-lg ${customer.balance > 0 ? 'bg-rose-50 text-rose-600 dark:bg-rose-900/10 dark:text-rose-400' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/10 dark:text-emerald-400'}`}>
                        {formatCurrency(customer.balance)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${customer.status === 'active' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400'}`}>
                        {customer.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs font-medium">{formatDate(customer.lastActivity)}</td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openViewModal(customer)} className="p-2 text-primary-600 hover:bg-primary-50 rounded-xl transition-all"><Icon name="eye" size={16} /></button>
                        <button onClick={() => openEditModal(customer)} className="p-2 text-amber-500 hover:bg-amber-50 rounded-xl transition-all"><Icon name="pencil" size={16} /></button>
                        <button onClick={() => { setCustomerToDelete(customer); setIsDeleteOpen(true); }} className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-all"><Icon name="trash-2" size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : loading ? (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-slate-400 text-sm font-medium">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin mb-4"></div>
                    <p>Loading customers...</p>
                  </div>
                </td></tr>
              ) : (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-slate-400 text-sm font-medium">No customers found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col sm:flex-row justify-between items-center gap-4">
           <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Page {currentPage} of {totalPages || 1}
           </div>
           
           <div className="flex items-center space-x-4">
              <div className="flex gap-2">
                <button 
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="w-10 h-10 flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 disabled:opacity-50 hover:bg-slate-50 transition-all shadow-sm"
                >
                  <Icon name="chevron-left" size={18} />
                </button>
                <button 
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages || totalPages === 0}
                  className="w-10 h-10 flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 disabled:opacity-50 hover:bg-slate-50 transition-all shadow-sm"
                >
                  <Icon name="chevron-right" size={18} />
                </button>
              </div>
           </div>
        </div>
      </div>

      {/* Main Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] animate-slide-in border border-slate-200 dark:border-slate-700">
            <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-widest">
                {modalMode === 'view' ? 'Profile' : modalMode === 'edit' ? 'Edit Details' : 'New Customer'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-all"><Icon name="x" size={20}/></button>
            </div>
            
            <div className="p-8 overflow-y-auto">
              {modalMode === 'view' && currentCustomer ? (
                 <div className="space-y-8">
                    <div className="flex items-center space-x-6">
                      <div className="w-20 h-20 bg-primary-600 text-white rounded-3xl flex items-center justify-center text-3xl font-black shadow-xl shadow-primary-500/20">
                        {currentCustomer.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white">{currentCustomer.name}</h3>
                        <div className={`mt-2 inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${currentCustomer.status === 'active' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-slate-200 text-slate-600'}`}>
                           {currentCustomer.status}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div className="bg-slate-50 dark:bg-slate-900/40 p-6 rounded-3xl border border-slate-100 dark:border-slate-700/50">
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Contact Info</h4>
                          <div className="space-y-4">
                             <div className="flex items-center gap-3">
                                <div className="p-2 bg-white dark:bg-slate-800 rounded-lg shadow-sm"><Icon name="mail" size={14} className="text-primary-500" /></div>
                                <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{currentCustomer.email}</span>
                             </div>
                             <div className="flex items-center gap-3">
                                <div className="p-2 bg-white dark:bg-slate-800 rounded-lg shadow-sm"><Icon name="phone" size={14} className="text-primary-500" /></div>
                                <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{currentCustomer.mobile}</span>
                             </div>
                          </div>
                       </div>

                       <div className="bg-slate-50 dark:bg-slate-900/40 p-6 rounded-3xl border border-slate-100 dark:border-slate-700/50">
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Account Summary</h4>
                          <div className="space-y-4">
                             <div className="flex justify-between items-center">
                                <span className="text-xs font-bold text-slate-500">Current Balance</span>
                                <span className={`text-lg font-black ${currentCustomer.balance >= 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                  {formatCurrency(currentCustomer.balance)}
                                </span>
                             </div>
                             <div className="flex justify-between items-center">
                                <span className="text-xs font-bold text-slate-500">Member Since</span>
                                <span className="text-xs font-black text-slate-900 dark:text-white">{formatDate(currentCustomer.joinDate)}</span>
                             </div>
                          </div>
                       </div>
                    </div>
                 </div>
              ) : (
                <form id="editForm" onSubmit={handleSave} className="space-y-6">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1">
                        <label className="text-xs font-black uppercase text-slate-400 tracking-widest">Full Name</label>
                        <input 
                          type="text" 
                          required
                          className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white font-bold"
                          value={formData.name || ''}
                          onChange={e => setFormData({...formData, name: e.target.value})}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-black uppercase text-slate-400 tracking-widest">Email Address</label>
                        <input 
                          type="email" 
                          required
                          className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white font-bold"
                          value={formData.email || ''}
                          onChange={e => setFormData({...formData, email: e.target.value})}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-black uppercase text-slate-400 tracking-widest">Mobile Number</label>
                        <input 
                          type="text" 
                          required
                          className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white font-bold"
                          value={formData.mobile || ''}
                          onChange={e => setFormData({...formData, mobile: e.target.value})}
                        />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs font-black uppercase text-slate-400 tracking-widest">Address</label>
                        <input 
                          type="text" 
                          required
                          className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white font-bold"
                          value={formData.address || ''}
                          onChange={e => setFormData({...formData, address: e.target.value})}
                        />
                      </div>
                   </div>
                </form>
              )}
            </div>
            
            <div className="px-8 py-6 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50/50 dark:bg-slate-900/50">
              {modalMode !== 'view' && (
                <>
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="px-6 py-3 border border-slate-200 dark:border-slate-700 text-slate-500 font-bold rounded-2xl hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    form="editForm"
                    type="submit"
                    disabled={isLoading}
                    className="px-8 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase text-xs tracking-widest hover:scale-105 transition-all shadow-xl"
                  >
                    {isLoading ? <Icon name="loader-2" className="animate-spin" size={16} /> : 'Save Customer'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {isDeleteOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md transition-opacity" onClick={() => !isLoading && setIsDeleteOpen(false)} />
           <div className="relative bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-sm p-8 animate-slide-in text-center border border-slate-200 dark:border-slate-700">
              <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mb-6 mx-auto">
                 <Icon name="alert-triangle" size={32} />
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2 uppercase tracking-widest">Confirm Deletion</h3>
              <p className="text-slate-500 text-sm mb-8 leading-relaxed">
                 Are you sure? This will permanently remove the customer record and all associated history.
              </p>
              <div className="flex gap-3">
                 <button onClick={() => setIsDeleteOpen(false)} className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold rounded-2xl hover:bg-slate-200 transition-all">Cancel</button>
                 <button onClick={handleDelete} className="flex-1 px-4 py-3 bg-rose-600 text-white font-bold rounded-2xl hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/20 uppercase tracking-widest text-[10px]">Delete</button>
              </div>
           </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};