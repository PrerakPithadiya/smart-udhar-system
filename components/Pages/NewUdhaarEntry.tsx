import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Customer, Item, ItemCategory, BillItem, UdhaarTransaction } from '../../types';
import { useData } from '../../context/DataContext';
import { Icon } from '../ui/Icon';
import { useToast } from '../../context/ToastContext';
import { BillPrintTemplate } from '../Printing/BillPrintTemplate';

// Helper to format Date object to local YYYY-MM-DDTHH:mm for datetime-local input
const formatToLocalDatetime = (dateInput: string | Date | undefined) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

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

interface NewUdhaarEntryProps {
  onNavigate: (view: string) => void;
}

export const NewUdhaarEntry: React.FC<NewUdhaarEntryProps> = ({ onNavigate }) => {
  const { addToast } = useToast();
  const { customers, items: allItems, addTransaction, addCustomer } = useData();
  
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const [billDate, setBillDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [isPaid, setIsPaid] = useState(false);
  // Default to local time string for the input
  const [paidDate, setPaidDate] = useState(formatToLocalDatetime(new Date()));
  const [category, setCategory] = useState<ItemCategory>('Fertilizers');
  const [notes, setNotes] = useState('');

  const [items, setItems] = useState<BillItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [transportCharge, setTransportCharge] = useState(0);
  const [manualRoundOff, setManualRoundOff] = useState<number | null>(null);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [itemSearch, setItemSearch] = useState('');
  const [itemCategoryFilter, setItemCategoryFilter] = useState<'All Categories' | ItemCategory>('All Categories');

  const [transactionToPrint, setTransactionToPrint] = useState<UdhaarTransaction | null>(null);

  const filteredCustomers = useMemo(() => {
    if (!customerSearch) return [];
    const q = customerSearch.toLowerCase();
    return customers.filter(c => 
      c.name.toLowerCase().includes(q) || c.mobile.includes(q)
    ).slice(0, 5);
  }, [customerSearch, customers]);

  const filteredItems = useMemo(() => {
    let result = allItems;
    if (itemCategoryFilter !== 'All Categories') {
      result = result.filter(i => i.category === itemCategoryFilter);
    }
    if (itemSearch) {
      const q = itemSearch.toLowerCase();
      result = result.filter(i => i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q));
    }
    return result;
  }, [itemCategoryFilter, itemSearch, allItems]);

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.amount, 0), [items]);
  
  const roundOff = useMemo(() => {
    if (manualRoundOff !== null) return manualRoundOff;
    const totalBeforeRound = subtotal - discount + transportCharge;
    return Math.round(totalBeforeRound) - totalBeforeRound;
  }, [subtotal, discount, transportCharge, manualRoundOff]);

  const finalAmount = subtotal - discount + transportCharge + roundOff;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowCustomerDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer);
    setCustomerSearch('');
    setShowCustomerDropdown(false);
  };

  const handleQuickAddCustomer = () => {
    const today = new Date().toISOString().split('T')[0];
    const newId = `CUST-${Date.now().toString().slice(-6)}`;
    
    // Check if the input looks like a mobile number or name
    const isMobile = /^\d{10}$/.test(customerSearch);
    
    const newCustomer: Customer = {
      id: newId,
      name: isMobile ? 'New Customer' : customerSearch,
      email: '',
      mobile: isMobile ? customerSearch : '',
      balance: 0,
      status: 'active',
      lastActivity: today,
      joinDate: today,
      address: '',
    };

    addCustomer(newCustomer);
    setSelectedCustomer(newCustomer);
    setCustomerSearch('');
    setShowCustomerDropdown(false);
    addToast(`New customer "${newCustomer.name}" added successfully.`, 'success');
  };

  const handleClearCustomer = () => {
    setSelectedCustomer(null);
  };

  const handleAddItemFromSidebar = (item: Item) => {
    if (items.some(i => i.itemId === item.id)) {
      addToast(`${item.name} is already added.`, 'warning');
      return;
    }

    const newItem: BillItem = {
      id: Date.now().toString(),
      itemId: item.id,
      name: item.name,
      quantity: 1,
      unit: item.unit,
      rate: item.price,
      amount: item.price
    };

    setItems(prev => [...prev, newItem]);
    addToast(`${item.name} added.`, 'success');
    setIsSidebarOpen(false);
  };

  const handleUpdateItem = (index: number, field: keyof BillItem, value: number) => {
    setItems(prev => {
      const newItems = [...prev];
      const item = { ...newItems[index], [field]: value };
      if (field === 'quantity' || field === 'rate') {
        item.amount = (Number(item.quantity) || 0) * (Number(item.rate) || 0);
      }
      newItems[index] = item;
      return newItems;
    });
  };

  const handleRemoveItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const setSettlementToNow = () => {
    setPaidDate(formatToLocalDatetime(new Date()));
    addToast('Settlement date set to current time.', 'info');
  };

  const handleSave = (print: boolean = false) => {
    if (!selectedCustomer) {
      addToast('Please select a customer.', 'error');
      return;
    }
    if (items.length === 0) {
      addToast('Please add at least one item.', 'error');
      return;
    }

    const billNo = `INV-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
    
    const newTransaction: UdhaarTransaction = {
      id: Date.now().toString(),
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      billNumber: billNo,
      date: billDate,
      // Convert local string back to ISO for storage
      paidDate: isPaid ? new Date(paidDate).toISOString() : undefined,
      dueDate: dueDate,
      amount: finalAmount,
      status: isPaid ? 'Paid' : 'Unpaid',
      category: category,
      items: items,
      notes: notes,
      discount: discount,
      transportCharge: transportCharge,
      roundOff: roundOff
    };

    addTransaction(newTransaction);
    addToast(print ? 'Preparing print...' : 'Saving entry...', 'info');

    if (print) {
      setTransactionToPrint(newTransaction);
      setTimeout(() => {
        window.print();
        setTimeout(() => onNavigate('udhaar'), 1000);
      }, 500);
    } else {
      setTimeout(() => {
        addToast(`Udhaar entry created successfully! Bill #${billNo} generated.`, 'success');
        onNavigate('udhaar');
      }, 1500);
    }
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-900">
      <BillPrintTemplate transaction={transactionToPrint} />

      <div className="sticky top-0 z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-6 py-4 flex items-center justify-between shadow-sm print:hidden">
        <div className="flex items-center gap-4">
          <button onClick={() => onNavigate('udhaar')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-500">
            <Icon name="arrow-left" size={20} />
          </button>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">New Entry</h1>
        </div>
        <div className="flex gap-3">
          <button onClick={() => handleSave(true)} className="px-4 py-2 border border-primary-600 text-primary-600 dark:text-primary-400 rounded-lg text-sm font-medium hover:bg-primary-50 transition-colors flex items-center gap-2">
            <Icon name="printer" size={16} /> Save & Print
          </button>
          <button onClick={() => handleSave(false)} className="px-6 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 shadow-sm transition-colors">
            Save Entry
          </button>
        </div>
      </div>

      <div className="p-6 max-w-[1600px] mx-auto space-y-6 pb-24 print:hidden">
        
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <h2 className="text-sm font-bold uppercase text-slate-500 tracking-wider mb-4">Customer Details</h2>
          <div className="relative" ref={searchRef}>
            {!selectedCustomer ? (
              <div className="relative">
                <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  value={customerSearch}
                  onChange={(e) => { setCustomerSearch(e.target.value); setShowCustomerDropdown(true); }}
                  onFocus={() => setShowCustomerDropdown(true)}
                  placeholder="Search existing customer or type to add new..."
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none dark:text-white"
                />
                {showCustomerDropdown && customerSearch && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-30 max-h-60 overflow-y-auto">
                    {filteredCustomers.map(customer => (
                      <div key={customer.id} onClick={() => handleCustomerSelect(customer)} className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer border-b last:border-0">
                        <p className="font-bold text-slate-900 dark:text-white">{customer.name}</p>
                        <p className="text-xs text-slate-500">{customer.mobile}</p>
                      </div>
                    ))}
                    <div 
                      onClick={handleQuickAddCustomer}
                      className="px-4 py-3 bg-primary-50 dark:bg-primary-900/20 hover:bg-primary-100 dark:hover:bg-primary-900/40 cursor-pointer text-primary-600 dark:text-primary-400 font-bold flex items-center gap-2"
                    >
                      <Icon name="plus-circle" size={18} />
                      <span>Add "{customerSearch}" as New Customer</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 border border-primary-200 rounded-lg animate-fade-in">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-bold">{selectedCustomer.name.charAt(0)}</div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{selectedCustomer.name}</h3>
                    <p className="text-xs text-slate-500">{selectedCustomer.mobile || 'No mobile added'}</p>
                  </div>
                </div>
                <button onClick={handleClearCustomer} className="p-2 text-slate-400 hover:text-red-500 transition-colors"><Icon name="x" size={20} /></button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase text-slate-500 tracking-wider">Transaction Info</h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Bill Date</label>
              <input type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} min={billDate} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase text-slate-500 tracking-wider">Account Settlement</h2>
            <div className="flex items-center gap-3">
               <input 
                 id="paid-status" 
                 type="checkbox" 
                 checked={isPaid} 
                 onChange={(e) => setIsPaid(e.target.checked)}
                 className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 border-slate-300 rounded cursor-pointer"
               />
               <label htmlFor="paid-status" className="text-sm font-bold text-slate-700 dark:text-slate-300 cursor-pointer">Mark as Settled (Paid)</label>
            </div>
            {isPaid && (
              <div className="animate-fade-in bg-emerald-50 dark:bg-emerald-900/10 p-3 rounded-lg border border-emerald-100 dark:border-emerald-800/30">
                <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-emerald-700 uppercase">Settlement Date/Time</label>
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
                  value={paidDate} 
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) {
                      setPaidDate(val);
                    }
                  }}
                  className="w-full bg-white dark:bg-slate-700 border border-emerald-200 dark:border-emerald-800/50 rounded px-2 py-1.5 text-sm dark:text-white"
                />
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
           <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm font-bold uppercase text-slate-500 tracking-wider">Items Breakdown</h2>
              <button onClick={() => setIsSidebarOpen(true)} className="flex items-center gap-2 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-bold hover:bg-primary-700">
                 <Icon name="plus" size={14} /> Add Item
              </button>
           </div>
           <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                 <thead className="bg-slate-50 dark:bg-slate-900 text-xs font-bold uppercase text-slate-500">
                    <tr>
                       <th className="px-4 py-2">Item</th>
                       <th className="px-4 py-2 w-24 text-right">Qty</th>
                       <th className="px-4 py-2 w-32 text-right">Price</th>
                       <th className="px-4 py-2 w-32 text-right">Total</th>
                       <th className="px-4 py-2 w-10"></th>
                    </tr>
                 </thead>
                 <tbody className="divide-y dark:divide-slate-700">
                    {items.map((item, idx) => (
                       <tr key={idx}>
                          <td className="px-4 py-2 font-medium">{item.name}</td>
                          <td className="px-4 py-2"><input type="number" value={item.quantity} onChange={(e) => handleUpdateItem(idx, 'quantity', parseFloat(e.target.value))} className="w-full text-right bg-transparent border-b dark:border-slate-700 focus:outline-none" /></td>
                          <td className="px-4 py-2"><input type="number" value={item.rate} onChange={(e) => handleUpdateItem(idx, 'rate', parseFloat(e.target.value))} className="w-full text-right bg-transparent border-b dark:border-slate-700 focus:outline-none" /></td>
                          <td className="px-4 py-2 text-right font-bold">{formatCurrency(item.amount)}</td>
                          <td className="px-4 py-2"><button onClick={() => handleRemoveItem(idx)} className="text-red-500"><Icon name="trash-2" size={14} /></button></td>
                       </tr>
                    ))}
                    {items.length === 0 && (
                      <tr><td colSpan={5} className="py-10 text-center text-slate-400">No items added yet.</td></tr>
                    )}
                 </tbody>
              </table>
           </div>
           <div className="mt-6 flex justify-end">
              <div className="w-full max-w-xs space-y-2">
                 <div className="flex justify-between text-sm"><span>Subtotal:</span> <span className="font-bold">{formatCurrency(subtotal)}</span></div>
                 <div className="flex justify-between text-lg font-black bg-primary-50 dark:bg-primary-900/20 p-2 rounded"><span>Final Total:</span> <span>{formatCurrency(finalAmount)}</span></div>
              </div>
           </div>
        </div>
      </div>

      {isSidebarOpen && (
        <>
           <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 print:hidden" onClick={() => setIsSidebarOpen(false)} />
           <div className="fixed top-0 right-0 bottom-0 w-[400px] bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col print:hidden">
              <div className="px-6 py-4 border-b dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
                 <h2 className="font-bold">Select Items</h2>
                 <button onClick={() => setIsSidebarOpen(false)}><Icon name="x" size={20} /></button>
              </div>
              
              {/* Category Filter */}
              <div className="px-4 py-3 border-b dark:border-slate-700">
                 <div className="flex items-center gap-2 mb-2">
                    <Icon name="filter" size={16} className="text-slate-400" />
                    <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Filter by Category</span>
                 </div>
                 <div className="flex flex-wrap gap-2">
                    <button
                       onClick={() => setItemCategoryFilter('All Categories')}
                       className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                          itemCategoryFilter === 'All Categories'
                             ? 'bg-primary-600 text-white'
                             : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                       }`}
                    >
                       Show All Items
                    </button>
                    {Array.from(new Set(allItems.map(item => item.category))).map(category => (
                       <button
                          key={category}
                          onClick={() => setItemCategoryFilter(category)}
                          className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                             itemCategoryFilter === category
                                ? 'bg-primary-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                       >
                          {category}
                       </button>
                    ))}
                 </div>
              </div>
              
              {/* Search Input */}
              <div className="px-4 py-3 border-b dark:border-slate-700">
                 <div className="relative">
                    <input
                       type="text"
                       placeholder="Search items..."
                       value={itemSearch}
                       onChange={e => setItemSearch(e.target.value)}
                       className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
                    />
                    <Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                 </div>
              </div>
              
              {/* Items List */}
              <div className="p-4 flex-1 overflow-y-auto space-y-2">
                 {filteredItems.length > 0 ? (
                    filteredItems.map(item => (
                       <div key={item.id} onClick={() => handleAddItemFromSidebar(item)} className="p-3 border dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors">
                          <div className="flex justify-between items-start">
                             <div className="flex-1">
                                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{item.name}</h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{formatCurrency(item.price)} / {item.unit}</p>
                                <span className="inline-block px-2 py-0.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full mt-1">
                                   {item.category}
                                </span>
                             </div>
                             <button className="p-1.5 text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors">
                                <Icon name="plus" size={16} />
                             </button>
                          </div>
                       </div>
                    ))
                 ) : (
                    <div className="text-center py-8">
                       <Icon name="package" size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                       <p className="text-sm text-slate-500 dark:text-slate-400">
                          {itemCategoryFilter === 'All Categories' && !itemSearch
                             ? 'No items available'
                             : `No items found${itemCategoryFilter !== 'All Categories' ? ` in ${itemCategoryFilter}` : ''}${itemSearch ? ` for "${itemSearch}"` : ''}`
                          }
                       </p>
                    </div>
                 )}
              </div>
           </div>
        </>
      )}
    </div>
  );
};