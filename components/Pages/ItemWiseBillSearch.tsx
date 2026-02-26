import React, { useState, useEffect, useMemo, useRef } from 'react';
import { UdhaarTransaction, Item, BillItem, Customer } from '../../types';
import { useData } from '../../context/DataContext';
import { Icon } from '../ui/Icon';
import { useToast } from '../../context/ToastContext';
import { BillPrintTemplate } from '../Printing/BillPrintTemplate';

const HighlightedText: React.FC<{ text: string; highlight: string }> = ({ text, highlight }) => {
  if (!highlight.trim()) return <span>{text}</span>;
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

interface ItemWiseBillSearchProps {
    onNavigate?: (view: string) => void;
}

export const ItemWiseBillSearch: React.FC<ItemWiseBillSearchProps> = ({ onNavigate }) => {
  const { addToast } = useToast();
  const { transactions, items } = useData();

  const [itemSearchQuery, setItemSearchQuery] = useState('');
  const [billSearchQuery, setBillSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const itemSearchRef = useRef<HTMLDivElement>(null);

  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 365)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });

  const [searchResults, setSearchResults] = useState<UdhaarTransaction[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [transactionToPrint, setTransactionToPrint] = useState<UdhaarTransaction | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [currentBill, setCurrentBill] = useState<UdhaarTransaction | null>(null);

  const filteredItemOptions = useMemo(() => {
    if (!itemSearchQuery.trim()) return [];
    const q = itemSearchQuery.toLowerCase();
    return items.filter(i => i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q)).slice(0, 8);
  }, [itemSearchQuery, items]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (itemSearchRef.current && !itemSearchRef.current.contains(event.target as Node)) {
        setShowItemDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto-search logic: Trigger search when an item is selected or bill query is entered
  useEffect(() => {
    if (selectedItem || billSearchQuery.length >= 1) {
      performSearch();
    } else if (billSearchQuery === '' && !selectedItem) {
      setSearchResults([]);
      setHasSearched(false);
    }
  }, [selectedItem, billSearchQuery]);

  const handleSelectItem = (item: Item) => {
    setSelectedItem(item);
    setItemSearchQuery('');
    setShowItemDropdown(false);
    setBillSearchQuery(''); // Clear bill search when item is selected
  };

  const performSearch = () => {
    setIsSearching(true);
    // Add small delay to feel like a real lookup
    const timer = setTimeout(() => {
      let results = [...transactions];

      // Filter by Item if selected
      if (selectedItem) {
        results = results.filter(bill => bill.items?.some(i => i.itemId === selectedItem.id));
      }

      // Filter by Bill Number if entered
      if (billSearchQuery.trim()) {
        results = results.filter(bill => bill.billNumber.toLowerCase().includes(billSearchQuery.trim().toLowerCase()));
      }

      // Filter by Date Range (only if searching by item or showing general results)
      if (selectedItem || !billSearchQuery.trim()) {
        const start = new Date(dateRange.start);
        const end = new Date(dateRange.end);
        end.setHours(23, 59, 59, 999);
        results = results.filter(bill => {
          const bDate = new Date(bill.date);
          return bDate >= start && bDate <= end;
        });
      }

      results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setSearchResults(results);
      setHasSearched(true);
      setIsSearching(false);
    }, 300);
    return () => clearTimeout(timer);
  };

  const handlePrint = (t: UdhaarTransaction) => {
    setTransactionToPrint(t);
    addToast(`Preparing high-quality PDF for Bill #${t.billNumber}...`, 'info');
    // Small delay to ensure the print template DOM is updated with the selected transaction
    setTimeout(() => {
        window.print();
    }, 600);
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="animate-fade-in p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6 print:hidden">
      <BillPrintTemplate transaction={transactionToPrint} />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-wider">Bill Search & Export</h1>
          <p className="text-slate-500 text-sm mt-1">Generate professional PDF invoices for any record</p>
        </div>
      </div>

      {/* Search Bar Section */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm p-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Item Search */}
          <div className="relative" ref={itemSearchRef}>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 tracking-widest">Lookup by Product</label>
            <div className="relative">
              {selectedItem ? (
                 <div className="flex items-center w-full px-4 py-3 bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-2xl">
                    <div className="w-8 h-8 rounded-lg bg-primary-600 text-white flex items-center justify-center mr-3 font-bold">
                       <Icon name="package" size={16} />
                    </div>
                    <span className="font-bold text-slate-900 dark:text-white flex-1">{selectedItem.name} <span className="text-xs text-slate-400 font-mono">({selectedItem.code})</span></span>
                    <button onClick={() => setSelectedItem(null)} className="p-1 text-slate-400 hover:text-rose-500 transition-colors">
                       <Icon name="x" size={18} />
                    </button>
                 </div>
              ) : (
                <div className="relative">
                  <Icon name="search" size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input 
                    type="text" 
                    value={itemSearchQuery}
                    onChange={(e) => { setItemSearchQuery(e.target.value); setShowItemDropdown(true); }}
                    onFocus={() => setShowItemDropdown(true)}
                    placeholder="Enter product name or code..."
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-2xl focus:ring-2 focus:ring-primary-500 outline-none dark:text-white font-bold transition-all"
                  />
                </div>
              )}
              {showItemDropdown && filteredItemOptions.length > 0 && !selectedItem && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl z-30 overflow-hidden">
                  {filteredItemOptions.map(item => (
                    <div key={item.id} onClick={() => handleSelectItem(item)} className="px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer border-b border-slate-100 dark:border-slate-700 last:border-0 group">
                      <p className="font-bold text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors">{item.name}</p>
                      <p className="text-[10px] text-slate-500 font-mono uppercase tracking-tighter">Code: {item.code} • {item.category}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bill Number Search */}
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 tracking-widest">Lookup by Bill Number</label>
            <div className="relative">
              <Icon name="hash" size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                value={billSearchQuery}
                onChange={(e) => { 
                  const val = e.target.value;
                  setBillSearchQuery(val); 
                  if (val) setSelectedItem(null); 
                }}
                placeholder="Enter bill digits (e.g. 1024)..."
                className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-2xl focus:ring-2 focus:ring-primary-500 outline-none dark:text-white font-bold transition-all"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 items-end border-t border-slate-100 dark:border-slate-700 pt-6">
           <div className="grid grid-cols-2 gap-4 flex-1">
              <div>
                 <label className="block text-[10px] font-black uppercase text-slate-400 mb-2">Search From</label>
                 <input type="date" value={dateRange.start} onChange={(e) => setDateRange({...dateRange, start: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary-500 dark:text-white font-bold" />
              </div>
              <div>
                 <label className="block text-[10px] font-black uppercase text-slate-400 mb-2">Search To</label>
                 <input type="date" value={dateRange.end} onChange={(e) => setDateRange({...dateRange, end: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary-500 dark:text-white font-bold" />
              </div>
           </div>

           <button onClick={performSearch} disabled={isSearching || (!selectedItem && !billSearchQuery)} className="w-full lg:w-auto px-8 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase text-xs tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl disabled:opacity-50 disabled:scale-100">
              {isSearching ? <Icon name="loader-2" className="animate-spin" size={20} /> : <><Icon name="search" size={20} className="inline mr-2" /> Refresh Search</>}
           </button>
        </div>
      </div>

      {/* Results Section - Table Format */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden min-h-[400px] flex flex-col">
        {hasSearched ? (
           <>
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/30">
               <div className="flex items-center gap-4">
                  <h2 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                     Found {searchResults.length} {searchResults.length === 1 ? 'Bill' : 'Bills'}
                  </h2>
                  {selectedItem && (
                    <div className="text-[10px] font-black uppercase text-primary-600 bg-primary-50 dark:bg-primary-900/20 px-3 py-1 rounded-full">
                       Product: {selectedItem.name}
                    </div>
                  )}
               </div>
               
               {searchResults.length > 0 && (
                 <button onClick={() => window.print()} className="px-4 py-1.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-full font-black uppercase text-[10px] tracking-widest flex items-center gap-2 hover:scale-105 transition-all shadow-md">
                    <Icon name="printer" size={14} /> Print This View
                 </button>
               )}
            </div>
            
            <div className="overflow-x-auto flex-1">
               <table className="w-full min-w-[1000px] text-left border-collapse table-auto">
                 <thead className="bg-slate-50/50 dark:bg-slate-900/50 text-[10px] uppercase font-black text-slate-400 dark:text-slate-500 tracking-widest border-b border-slate-100 dark:border-slate-700">
                   <tr>
                     <th className="px-6 py-4">Bill No</th>
                     <th className="px-6 py-4">Customer Name</th>
                     <th className="px-6 py-4">Date</th>
                     <th className="px-6 py-4">Category</th>
                     <th className="px-6 py-4 text-right">Total Amount</th>
                     <th className="px-6 py-4 text-center">Status</th>
                     <th className="px-6 py-4 text-center">Print / PDF</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                   {searchResults.length > 0 ? (
                     searchResults.map((bill) => (
                       <tr key={bill.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/20 transition-colors group">
                         <td className="px-6 py-4">
                           <span className="font-mono text-xs font-black text-primary-600">
                             <HighlightedText text={bill.billNumber} highlight={billSearchQuery} />
                           </span>
                         </td>
                         <td className="px-6 py-4 font-bold text-slate-900 dark:text-white text-sm">
                           {bill.customerName}
                         </td>
                         <td className="px-6 py-4 text-slate-500 text-xs font-medium">
                           {formatDate(bill.date)}
                         </td>
                         <td className="px-6 py-4">
                            <span className="text-[10px] font-black uppercase text-slate-400 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded">
                              {bill.category}
                            </span>
                         </td>
                         <td className="px-6 py-4 text-right font-black text-slate-900 dark:text-white text-sm">
                           {formatCurrency(bill.amount)}
                         </td>
                         <td className="px-6 py-4 text-center">
                            <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${bill.status === 'Paid' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-rose-500 text-white shadow-lg shadow-rose-500/20'}`}>
                              {bill.status}
                            </span>
                         </td>
                         <td className="px-6 py-4 text-center">
                            <div className="flex items-center justify-center space-x-1">
                               <button 
                                 onClick={() => handlePrint(bill)} 
                                 className="flex items-center gap-2 px-3 py-1.5 bg-primary-600 text-white rounded-xl font-black uppercase text-[9px] tracking-widest hover:bg-primary-700 transition-all shadow-lg shadow-primary-500/20" 
                                 title="Download/Print PDF"
                               >
                                  <Icon name="file-text" size={14} />
                                  <span>PDF Bill</span>
                               </button>
                               <button 
                                 onClick={() => { setCurrentBill(bill); setViewModalOpen(true); }}
                                 className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-all" 
                                 title="Quick View Details"
                               >
                                  <Icon name="eye" size={16} />
                               </button>
                            </div>
                         </td>
                       </tr>
                     ))
                   ) : (
                     <tr>
                        <td colSpan={7} className="px-6 py-20 text-center">
                           <div className="flex flex-col items-center text-slate-400">
                              <Icon name="search-x" size={48} className="mb-4 opacity-50" />
                              <p className="text-lg font-bold">No Records Found</p>
                              <p className="text-sm">Try different filters or check the bill number.</p>
                           </div>
                        </td>
                     </tr>
                   )}
                 </tbody>
               </table>
            </div>

            {/* Footer Summary - Total Count of results */}
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Items Displayed: <span className="text-slate-900 dark:text-white ml-1 font-mono">{searchResults.length}</span>
               </span>
               <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic opacity-60">
                  Ready for professional export • High-Quality 300DPI Render
               </div>
            </div>
           </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-12">
             <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center mb-6 border-2 border-dashed border-slate-200 dark:border-slate-700">
                <Icon name="search" size={32} className="opacity-30" />
             </div>
             <h3 className="text-xl font-bold text-slate-600 dark:text-slate-300">Start a Quick Lookup</h3>
             <p className="text-sm text-center max-w-xs mt-2">Enter a numeric bill ID or select a specific product to fetch and print historical records.</p>
          </div>
        )}
      </div>

      {/* Bill View Modal */}
      {viewModalOpen && currentBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setViewModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] animate-slide-in border border-slate-200 dark:border-slate-700">
            <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-widest">Bill Summary</h2>
              <button onClick={() => setViewModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-all"><Icon name="x" size={20}/></button>
            </div>
            
            <div className="p-8 overflow-y-auto space-y-8">
              <div className="flex justify-between items-start">
                 <div>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white">{currentBill.customerName}</h3>
                    <p className="text-slate-500 font-bold uppercase text-[10px] tracking-wider mt-1">Bill ID: {currentBill.billNumber} • Date: {formatDate(currentBill.date)}</p>
                 </div>
                 <span className={`inline-block px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${currentBill.status === 'Paid' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
                    {currentBill.status}
                 </span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700">
                 <table className="w-full text-sm text-left">
                    <thead className="bg-slate-100 dark:bg-slate-900 text-[10px] font-black uppercase text-slate-400 tracking-widest">
                       <tr>
                          <th className="px-4 py-3">Product</th>
                          <th className="px-4 py-3 text-right">Qty</th>
                          <th className="px-4 py-3 text-right">Price</th>
                          <th className="px-4 py-3 text-right">Total</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700 font-bold text-slate-700 dark:text-slate-300">
                       {currentBill.items?.map((item, idx) => (
                          <tr key={idx}>
                             <td className="px-4 py-3">{item.name}</td>
                             <td className="px-4 py-3 text-right">{item.quantity} {item.unit}</td>
                             <td className="px-4 py-3 text-right">₹{item.rate}</td>
                             <td className="px-4 py-3 text-right">₹{item.amount}</td>
                          </tr>
                       ))}
                    </tbody>
                 </table>
              </div>

              <div className="flex justify-end">
                 <div className="w-64 space-y-2">
                    <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                       <span>Subtotal</span>
                       <span>{formatCurrency(currentBill.amount)}</span>
                    </div>
                    <div className="flex justify-between text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter border-t border-slate-100 dark:border-slate-700 pt-2">
                       <span>Total</span>
                       <span>{formatCurrency(currentBill.amount)}</span>
                    </div>
                 </div>
              </div>
            </div>

            <div className="px-8 py-6 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50/50 dark:bg-slate-900/50">
               <button onClick={() => setViewModalOpen(false)} className="px-6 py-3 border border-slate-200 dark:border-slate-700 text-slate-500 font-bold rounded-2xl hover:bg-slate-50 transition-all uppercase text-[10px] tracking-widest">Close</button>
               <button onClick={() => {
                   // Navigate to edit page with the current bill
                   if (onNavigate) {
                       onNavigate('udhaar');
                       // Store the bill ID to edit in session storage for UdhaarManagement to pick up
                       sessionStorage.setItem('editTransactionId', currentBill.id);
                   } else {
                       // Fallback to window location
                       window.location.href = `#udhaar?edit=${currentBill.id}`;
                   }
                   setViewModalOpen(false);
               }} className="px-6 py-3 border border-amber-200 dark:border-amber-700 text-amber-600 dark:text-amber-400 font-bold rounded-2xl hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all uppercase text-[10px] tracking-widest flex items-center gap-2">
                   <Icon name="pencil" size={16} />
                   Edit
               </button>
               <button onClick={() => handlePrint(currentBill)} className="px-8 py-3 bg-primary-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:scale-105 transition-all shadow-xl shadow-primary-500/20 flex items-center gap-2">
                  <Icon name="printer" size={16} />
                  Print Tax Invoice
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
