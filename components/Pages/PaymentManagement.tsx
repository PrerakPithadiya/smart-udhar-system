import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { PaymentTransaction, Customer } from '../../types';
import { useData } from '../../context/DataContext';
import { Icon } from '../ui/Icon';
import { useToast } from '../../context/ToastContext';

// Helper to format Date object to local YYYY-MM-DDTHH:mm for datetime-local input
const formatToLocalDatetime = (dateInput: string | Date | undefined) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

// Debounce hook
const useDebounce = (value: string, delay: number) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Helper for highlighting text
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

interface PaymentManagementProps {
  initialSearch?: string;
}

export const PaymentManagement: React.FC<PaymentManagementProps> = ({ initialSearch }) => {
  const { addToast } = useToast();
  const { payments, customers, addPayment, updatePayment, deletePayment } = useData();

  // --- State ---
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 300); // 300ms debounce
  
  // Sorting
  const [sortConfig, setSortConfig] = useState<{ key: keyof PaymentTransaction; direction: 'asc' | 'desc' } | null>(null);
  
  // Filtering
  const [filterMode, setFilterMode] = useState<string>('All Modes');
  const [filterStatus, setFilterStatus] = useState<string>('All Status');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Selection
  const [selectedPaymentIds, setSelectedPaymentIds] = useState<Set<string>>(new Set());

  // Modals
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [currentPayment, setCurrentPayment] = useState<PaymentTransaction | null>(null);
  const [formData, setFormData] = useState<Partial<PaymentTransaction>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Initial Search Hook
  useEffect(() => {
    if (initialSearch) {
        setSearchQuery(initialSearch);
    }
  }, [initialSearch]);

  // Auto-trigger search when date range changes
  useEffect(() => {
    // Only trigger search if we have valid dates
    if (dateRange.start || dateRange.end) {
      // The existing filteredPayments useMemo will automatically update
      // No need to manually trigger search
      console.log('Date range changed, auto-triggering search');
    }
  }, [dateRange.start, dateRange.end]);

  // Auto-trigger search when search query changes
  useEffect(() => {
    // Only trigger search if we have a search query
    if (debouncedSearchQuery.trim()) {
      // The existing filteredPayments useMemo will automatically update
      // No need to manually trigger search
      console.log('Search query changed, auto-triggering search');
    }
  }, [debouncedSearchQuery]);

  // --- Derived Values (Memoized) ---

  const filteredPayments = useMemo(() => {
    let result = payments;

    // 1. Date Range
    if (dateRange.start) {
      result = result.filter(p => p.date >= dateRange.start);
    }
    if (dateRange.end) {
      result = result.filter(p => p.date <= dateRange.end);
    }

    // 2. Search
    if (debouncedSearchQuery) {
      const q = debouncedSearchQuery.toLowerCase();
      result = result.filter(p => 
        p.billNumber.toLowerCase().includes(q) || 
        p.customerName.toLowerCase().includes(q) ||
        p.mode.toLowerCase().includes(q)
      );
    }

    // 3. Column Filters
    if (filterMode !== 'All Modes') {
      result = result.filter(p => p.paymentMode === filterMode);
    }
    if (filterStatus !== 'All Status') {
      result = result.filter(p => p.status === filterStatus);
    }

    // 4. Sort
    if (sortConfig) {
      result = [...result].sort((a, b) => {
        if (a[sortConfig.key]! < b[sortConfig.key]!) return sortConfig.direction === 'asc' ? -1 : 1;
        if (a[sortConfig.key]! > b[sortConfig.key]!) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [payments, dateRange.start, dateRange.end, debouncedSearchQuery, filterMode, filterStatus, sortConfig]);

  const summary = useMemo(() => {
    const totalReceived = filteredPayments
        .filter(p => p.status === 'Paid')
        .reduce((sum, p) => sum + p.amount, 0);
    
    // Mock logic
    const pendingAmount = filteredPayments
        .filter(p => p.status === 'Pending')
        .reduce((sum, p) => sum + p.amount, 0);

    return { totalReceived, pendingAmount, count: filteredPayments.length };
  }, [filteredPayments]);

  const paginatedData = filteredPayments.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredPayments.length / pageSize);

  // --- Helpers ---

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const formatDateTime = (d: string) => new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  // --- Handlers ---

  const handleSort = (key: keyof PaymentTransaction) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key) {
        if (sortConfig.direction === 'asc') direction = 'desc';
        else { setSortConfig(null); return; }
    }
    setSortConfig({ key, direction });
  };

  const toggleSelectAll = () => {
    if (selectedPaymentIds.size === paginatedData.length) setSelectedPaymentIds(new Set());
    else setSelectedPaymentIds(new Set(paginatedData.map(p => p.id)));
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedPaymentIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedPaymentIds(newSet);
  };

  const handleExport = () => {
    addToast('Exporting data...', 'info');
    setTimeout(() => {
        const header = 'Bill No,Date,Customer,Amount,Mode,Reference,Status,Notes\n';
        const rows = filteredPayments.map(p => 
            `${p.billNumber},${p.date},"${p.customerName}",${p.amount},${p.paymentMode},${p.referenceNumber},${p.status},"${p.notes || ''}"`
        ).join('\n');
        const blob = new Blob([header + rows], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `payments_export_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        addToast('Export complete.', 'success');
    }, 1000);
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

  const handleImportPayments = async (file: File) => {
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

      const idxBill = idxFor('BillNo', 'Bill No');
      const idxDate = idxFor('Date');
      const idxCustomer = idxFor('Customer', 'CustomerName');
      const idxAmount = idxFor('Amount');
      const idxMode = idxFor('Mode', 'PaymentMode');
      const idxRef = idxFor('Reference', 'ReferenceNumber');
      const idxStatus = idxFor('Status');
      const idxNotes = idxFor('Notes', 'Remarks');

      if (idxBill === -1 || idxDate === -1 || idxCustomer === -1 || idxAmount === -1) {
        addToast('CSV must have at least Bill No, Date, Customer, and Amount columns.', 'error');
        return;
      }

      for (let r = 1; r < lines.length; r++) {
        const row = parseCSVLine(lines[r]);
        if (row.length === 0) continue;
        const get = (idx: number) => (idx >= 0 && row[idx] !== undefined ? row[idx].trim() : '');

        const billNumber = get(idxBill);
        const dateStr = get(idxDate);
        const customerName = get(idxCustomer);
        const amountStr = get(idxAmount);
        const modeRaw = get(idxMode) || 'Cash';
        const ref = get(idxRef);
        const statusRaw = (get(idxStatus) || 'Paid').toLowerCase();
        const notes = get(idxNotes);

        if (!billNumber || !dateStr || !customerName || !amountStr) {
          failed++;
          continue;
        }

        const amount = Number(amountStr);
        if (Number.isNaN(amount) || amount <= 0) {
          failed++;
          continue;
        }

        const customer = customers.find(
          c => c.name.trim().toLowerCase() === customerName.trim().toLowerCase(),
        );
        if (!customer) {
          // Customer not found; skip this row
          failed++;
          continue;
        }

        const status: PaymentTransaction['status'] =
          statusRaw === 'pending'
            ? 'Pending'
            : statusRaw === 'overdue'
            ? 'Overdue'
            : 'Paid';

        const paymentMode: PaymentTransaction['paymentMode'] =
          (['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Card', 'Online'] as const).includes(
            modeRaw as any,
          )
            ? (modeRaw as any)
            : 'Cash';

        const dateIso = new Date(dateStr).toISOString();
        const paidDate =
          status === 'Paid'
            ? new Date(dateStr).toISOString()
            : undefined;

        try {
          await addPayment({
            id: '',
            billNumber,
            customerId: customer.id,
            customerName: customer.name,
            date: dateIso,
            paidDate,
            amount,
            paymentMode,
            referenceNumber: ref,
            status,
            notes: notes || undefined,
          } as PaymentTransaction);
          imported++;
        } catch {
          failed++;
        }
      }

      if (imported > 0) {
        addToast(
          `Imported ${imported} payments from CSV${
            failed ? ` (${failed} rows skipped)` : ''
          }.`,
          'success',
        );
      } else {
        addToast('No payments were imported from CSV.', 'warning');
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
      void handleImportPayments(file);
    }
    e.target.value = '';
  };

  // CRUD
  const handleView = (p: PaymentTransaction) => {
      setCurrentPayment(p);
      setViewModalOpen(true);
  };

  const handleEdit = (p: PaymentTransaction) => {
      setCurrentPayment(p);
      setFormData({ ...p });
      setEditModalOpen(true);
  };

  const handleDeleteConfirm = (p: PaymentTransaction) => {
    setCurrentPayment(p);
    setDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (currentPayment) {
        deletePayment(currentPayment.id);
        setDeleteModalOpen(false);
        addToast('Payment record deleted.', 'success');
    }
  };
  
  const handleBulkDelete = () => {
     selectedPaymentIds.forEach(id => deletePayment(id));
     setSelectedPaymentIds(new Set());
     addToast('Selected payments deleted.', 'success');
  };

  const setSettlementToNow = () => {
    setFormData(prev => ({
      ...prev,
      status: 'Paid',
      paidDate: new Date().toISOString()
    }));
    addToast('Settlement date set to current time.', 'info');
  };

  const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoading(true);
      setTimeout(() => {
          if (currentPayment) {
             const updated = { ...currentPayment, ...formData } as PaymentTransaction;
             // Auto-fill settlement date if switched to Paid but empty
             if (updated.status === 'Paid' && !updated.paidDate) {
                 updated.paidDate = new Date().toISOString();
             }
             updatePayment(updated);
             addToast('Payment updated successfully', 'success');
          }
          setIsLoading(false);
          setEditModalOpen(false);
      }, 500);
  };

  return (
     <div className="animate-fade-in p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
           <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Payment Management</h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1">Track and manage all incoming payments</p>
           </div>
           <div className="flex gap-3">
               {selectedPaymentIds.size > 0 && (
                   <button onClick={handleBulkDelete} className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors flex items-center gap-2">
                       <Icon name="trash-2" size={16} /> Delete ({selectedPaymentIds.size})
                   </button>
               )}
               <button onClick={handleExport} className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-2">
                   <Icon name="download" size={16} /> Export
               </button>
               <label className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-2 cursor-pointer">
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
           </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-xl border border-emerald-100 dark:border-emerald-800">
               <div className="text-sm font-medium text-emerald-600 dark:text-emerald-400">Total Received (Filtered)</div>
               <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{formatCurrency(summary.totalReceived)}</div>
            </div>
            <div className="bg-amber-50 dark:bg-amber-900/20 p-6 rounded-xl border border-amber-100 dark:border-amber-800">
               <div className="text-sm font-medium text-amber-600 dark:text-amber-400">Pending Amount</div>
               <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{formatCurrency(summary.pendingAmount)}</div>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-100 dark:border-blue-800">
               <div className="text-sm font-medium text-blue-600 dark:text-blue-400">Transaction Count</div>
               <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{summary.count}</div>
            </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col xl:flex-row gap-4 justify-between items-center">
             <div className="flex flex-col md:flex-row gap-4 w-full xl:w-auto">
                 <div className="relative flex-1 md:flex-none md:w-64">
                    <input 
                      type="text" 
                      placeholder="Search by Bill No, Customer..." 
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none dark:text-white text-sm"
                      value={debouncedSearchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                    />
                    <Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                 </div>
                 
                 <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0">
                     <select value={filterMode} onChange={e => setFilterMode(e.target.value)} className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white cursor-pointer">
                         <option>All Modes</option>
                         <option>Cash</option>
                         <option>UPI</option>
                         <option>Bank Transfer</option>
                         <option>Cheque</option>
                         <option>Card</option>
                         <option>Online</option>
                     </select>
                     <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white cursor-pointer">
                         <option>All Status</option>
                         <option>Paid</option>
                         <option>Pending</option>
                         <option>Overdue</option>
                     </select>
                 </div>
             </div>

             <div className="flex items-center gap-2 w-full xl:w-auto">
                 <input type="date" value={dateRange.start} onChange={e => setDateRange({...dateRange, start: e.target.value})} className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm dark:text-white" />
                 <span className="text-slate-400">-</span>
                 <input type="date" value={dateRange.end} onChange={e => setDateRange({...dateRange, end: e.target.value})} className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm dark:text-white" />
             </div>
        </div>

        {/* Table Wrapper for Horizontal Scroll Isolation */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
           <div className="overflow-x-auto flex-1">
               <table className="w-full min-w-[1100px] text-left border-collapse table-auto">
                  <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 sticky top-0 z-10">
                      <tr>
                          <th className="px-6 py-4 w-12">
                              <input type="checkbox" checked={selectedPaymentIds.size === paginatedData.length && paginatedData.length > 0} onChange={toggleSelectAll} className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 w-4 h-4 cursor-pointer" />
                          </th>
                          <th className="px-6 py-4 w-32 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap" onClick={() => handleSort('billNumber')}>Bill No</th>
                          <th className="px-6 py-4 w-32 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap" onClick={() => handleSort('date')}>Date</th>
                          <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap" onClick={() => handleSort('customerName')}>Customer</th>
                          <th className="px-6 py-4 w-36 text-right cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap" onClick={() => handleSort('amount')}>Amount</th>
                          <th className="px-6 py-4 w-32 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap" onClick={() => handleSort('paymentMode')}>Mode</th>
                          <th className="px-6 py-4 w-28 whitespace-nowrap">Status</th>
                          <th className="px-6 py-4 w-36 whitespace-nowrap">Settled On</th>
                          <th className="px-6 py-4 w-32 text-center whitespace-nowrap">Action</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {paginatedData.length > 0 ? (
                          paginatedData.map(p => (
                              <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                  <td className="px-6 py-4"><input type="checkbox" checked={selectedPaymentIds.has(p.id)} onChange={() => toggleSelect(p.id)} className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 w-4 h-4 cursor-pointer" /></td>
                                  <td className="px-6 py-4 font-mono text-xs text-slate-600 dark:text-slate-400"><HighlightedText text={p.billNumber} highlight={searchQuery} /></td>
                                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300 text-sm">{formatDate(p.date)}</td>
                                  <td className="px-6 py-4 font-medium text-slate-900 dark:text-white"><HighlightedText text={p.customerName} highlight={searchQuery} /></td>
                                  <td className="px-6 py-4 text-right font-medium text-slate-900 dark:text-white">{formatCurrency(p.amount)}</td>
                                  <td className="px-6 py-4">
                                      <span className="text-sm text-slate-600 dark:text-slate-400 font-medium">
                                          {p.paymentMode}
                                      </span>
                                  </td>
                                  <td className="px-6 py-4">
                                      <span className={`px-2 py-0.5 rounded text-xs font-medium border ${
                                          p.status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800' :
                                          p.status === 'Pending' ? 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800' :
                                          'bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800'
                                      }`}>
                                          {p.status}
                                      </span>
                                  </td>
                                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400 text-sm whitespace-nowrap">
                                      {p.paidDate ? formatDate(p.paidDate) : '-'}
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                      <div className="flex items-center justify-center space-x-2">
                                          <button onClick={() => handleView(p)} className="p-2 text-primary-600 hover:bg-primary-50 rounded-full transition-colors"><Icon name="eye" size={18} /></button>
                                          <button onClick={() => handleEdit(p)} className="p-2 text-amber-500 hover:bg-amber-50 rounded-full transition-colors"><Icon name="pencil" size={18} /></button>
                                          <button onClick={() => handleDeleteConfirm(p)} className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"><Icon name="trash-2" size={18} /></button>
                                      </div>
                                  </td>
                              </tr>
                          ))
                      ) : (
                          <tr><td colSpan={9} className="px-6 py-12 text-center text-slate-500">No payments found matching your criteria.</td></tr>
                      )}
                  </tbody>
               </table>
           </div>
           
           {/* Pagination */}
           <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex flex-col sm:flex-row justify-between items-center gap-4">
               <div className="text-sm text-slate-500 dark:text-slate-400">
                  Showing <span className="font-medium text-slate-900 dark:text-white">{Math.min(filteredPayments.length, (currentPage - 1) * pageSize + 1)}</span> to <span className="font-medium text-slate-900 dark:text-white">{Math.min(filteredPayments.length, currentPage * pageSize)}</span> of <span className="font-medium text-slate-900 dark:text-white">{filteredPayments.length}</span> entries
               </div>
               <div className="flex items-center space-x-2">
                  <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }} className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-sm rounded-md px-2 py-1 focus:outline-none dark:text-white">
                     <option value={10}>10</option>
                     <option value={25}>25</option>
                     <option value={50}>50</option>
                  </select>
                  <div className="flex rounded-md shadow-sm">
                     <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="px-3 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-l-md hover:bg-slate-50 disabled:opacity-50 text-slate-600 dark:text-slate-300">Prev</button>
                     <span className="px-4 py-1 bg-white dark:bg-slate-800 border-t border-b border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-medium">{currentPage}</span>
                     <button onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages || totalPages === 0} className="px-3 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-r-md hover:bg-slate-50 disabled:opacity-50 text-slate-600 dark:text-slate-300">Next</button>
                  </div>
               </div>
           </div>
        </div>

        {/* View Modal */}
        {viewModalOpen && currentPayment && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
               <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setViewModalOpen(false)} />
               <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-lg p-6 animate-slide-in">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white">Payment Details</h3>
                      <button onClick={() => setViewModalOpen(false)} className="text-slate-400 hover:text-slate-600"><Icon name="x" size={24} /></button>
                  </div>
                  <div className="space-y-4">
                      <div className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                          <span className="text-slate-500">Bill Number</span>
                          <span className="font-mono font-medium text-slate-900 dark:text-white">{currentPayment.billNumber}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                          <span className="text-slate-500">Customer</span>
                          <span className="font-bold text-slate-900 dark:text-white">{currentPayment.customerName}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                          <span className="text-slate-500">Amount</span>
                          <span className="font-bold text-lg text-primary-600 dark:text-primary-400">{formatCurrency(currentPayment.amount)}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                          <span className="text-slate-500">Log Date</span>
                          <span className="text-slate-900 dark:text-white">{formatDate(currentPayment.date)}</span>
                      </div>
                      {currentPayment.paidDate && (
                        <div className="flex justify-between border-b border-emerald-50 dark:border-emerald-900/20 pb-2">
                            <span className="text-emerald-600 dark:text-emerald-400">Settled On</span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-300">{formatDateTime(currentPayment.paidDate)}</span>
                        </div>
                      )}
                      <div className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                          <span className="text-slate-500">Mode</span>
                          <span className="text-slate-900 dark:text-white">{currentPayment.paymentMode}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                          <span className="text-slate-500">Reference No</span>
                          <span className="font-mono text-slate-900 dark:text-white">{currentPayment.referenceNumber}</span>
                      </div>
                      <div className="flex justify-between items-center">
                          <span className="text-slate-500">Status</span>
                          <span className={`px-2 py-0.5 rounded text-sm font-medium ${
                              currentPayment.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 
                              currentPayment.status === 'Pending' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                          }`}>{currentPayment.status}</span>
                      </div>
                      {currentPayment.notes && (
                          <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-lg text-sm text-slate-600 dark:text-slate-400 italic">
                              "{currentPayment.notes}"
                          </div>
                      )}
                  </div>
               </div>
            </div>
        )}

        {/* Edit Modal */}
        {editModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => !isLoading && setEditModalOpen(false)} />
                <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-lg p-6 animate-slide-in">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Edit Payment</h3>
                    <form onSubmit={handleSave} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                           <div>
                               <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Amount</label>
                               <input type="number" value={formData.amount} onChange={e => setFormData({...formData, amount: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" />
                           </div>
                           <div>
                               <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
                               <input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" />
                           </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Mode</label>
                            <select value={formData.paymentMode} onChange={e => setFormData({...formData, paymentMode: e.target.value as any})} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white">
                                <option>Cash</option>
                                <option>UPI</option>
                                <option>Bank Transfer</option>
                                <option>Cheque</option>
                                <option>Card</option>
                                <option>Online</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reference No</label>
                            <input type="text" value={formData.referenceNumber} onChange={e => setFormData({...formData, referenceNumber: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
                            <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as any})} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white">
                                <option>Paid</option>
                                <option>Pending</option>
                                <option>Overdue</option>
                            </select>
                        </div>

                        {formData.status === 'Paid' && (
                          <div className="animate-fade-in bg-emerald-50 dark:bg-emerald-900/10 p-3 rounded-lg border border-emerald-100 dark:border-emerald-800/30">
                            <div className="flex justify-between items-center mb-1">
                                <label className="block text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">Settlement Date & Time</label>
                                <button 
                                  type="button"
                                  onClick={setSettlementToNow}
                                  className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded hover:bg-emerald-700 transition-colors uppercase font-bold"
                                >
                                  Set to Now
                                </button>
                            </div>
                            <input 
                              type="datetime-local" 
                              className="w-full bg-white dark:bg-slate-700 border border-emerald-200 dark:border-emerald-800/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-white"
                              value={formatToLocalDatetime(formData.paidDate)}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val) {
                                  // Update immediately if complete, or let user finish typing
                                  if (val.length === 16) {
                                      setFormData({...formData, paidDate: new Date(val).toISOString()});
                                  }
                                }
                              }}
                            />
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1">Adjust the settlement time manually if needed.</p>
                          </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                            <textarea value={formData.notes || ''} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white h-20 resize-none" />
                        </div>
                        <div className="flex justify-end gap-3 pt-4">
                            <button type="button" onClick={() => setEditModalOpen(false)} className="px-4 py-2 border rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">Cancel</button>
                            <button type="submit" disabled={isLoading} className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center gap-2">
                                {isLoading && <Icon name="loader-2" className="animate-spin" size={16} />} Save
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteModalOpen && currentPayment && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
               <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setDeleteModalOpen(false)} />
               <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-sm p-6 animate-slide-in text-center">
                  <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Icon name="alert-triangle" size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Delete Payment Record?</h3>
                  <p className="text-slate-500 dark:text-slate-400 mb-6">Are you sure you want to delete this payment of <span className="font-bold text-slate-900 dark:text-white">{formatCurrency(currentPayment.amount)}</span>? This action cannot be undone.</p>
                  <div className="flex gap-3">
                      <button onClick={() => setDeleteModalOpen(false)} className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-300 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">Cancel</button>
                      <button onClick={handleDelete} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">Delete</button>
                  </div>
               </div>
            </div>
        )}
     </div>
  );
};