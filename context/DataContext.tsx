import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import {
  UdhaarTransaction,
  Customer,
  Item,
  PaymentTransaction,
} from "../types";
import { customerOperations, itemOperations, udhaarTransactionOperations, paymentTransactionOperations, userSettingsOperations } from "../services/dataService";
import { useAuth } from "./AuthContext";

interface DataContextType {
  transactions: UdhaarTransaction[];
  addTransaction: (t: UdhaarTransaction) => Promise<void>;
  updateTransaction: (t: UdhaarTransaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  customers: Customer[];
  addCustomer: (c: Customer) => Promise<void>;
  updateCustomer: (c: Customer) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;

  items: Item[];
  addItem: (i: Item) => Promise<void>;
  updateItem: (i: Item) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  deleteCategory: (category: string, newCategory?: string) => Promise<void>;

  customCategories: string[];
  addCustomCategory: (name: string) => Promise<void>;
  removeCustomCategory: (name: string) => Promise<void>;

  payments: PaymentTransaction[];
  addPayment: (p: PaymentTransaction) => Promise<void>;
  updatePayment: (p: PaymentTransaction) => Promise<void>;
  deletePayment: (id: string) => Promise<void>;

  loading: boolean;
  error: string | null;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = (): DataContextType => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
};

// Mapping functions (minimal versions for demo)
const mapDbCustomerToCustomer = (dbCustomer: any): Customer => ({
  id: dbCustomer.id,
  name: dbCustomer.name,
  email: dbCustomer.email,
  mobile: dbCustomer.mobile || dbCustomer.phone || "",
  balance: dbCustomer.balance || 0,
  status: dbCustomer.status || "active",
  lastActivity: dbCustomer.lastActivity || new Date().toISOString(),
  address: dbCustomer.address,
  notes: dbCustomer.notes,
  joinDate: dbCustomer.joinDate || new Date().toISOString(),
  organization_id: dbCustomer.organization_id,
});

const mapDbItemToItem = (dbItem: any): Item => ({
  id: dbItem.id,
  name: dbItem.name,
  code: dbItem.code,
  hsnCode: dbItem.hsnCode || dbItem.hsn || "",
  price: dbItem.price || dbItem.saleRate || 0,
  unit: dbItem.unit || "Piece",
  category: dbItem.category,
  description: dbItem.description,
  createdAt: dbItem.createdAt || new Date().toISOString(),
  organization_id: dbItem.organization_id,
  customerId: dbItem.customerId,
});

const mapDbTransactionToTransaction = (dbTransaction: any, billMap: Map<string, any>): UdhaarTransaction => ({
  id: dbTransaction.id,
  customerId: dbTransaction.customerId,
  customerName: dbTransaction.customerName || "",
  billNumber: dbTransaction.billNumber || dbTransaction.bill_number || "",
  date: dbTransaction.date,
  paidDate: dbTransaction.paidDate,
  dueDate: dbTransaction.dueDate,
  amount: dbTransaction.amount || 0,
  status: dbTransaction.status || "Unpaid",
  category: dbTransaction.category || "Mixed",
  items: dbTransaction.items || [],
  notes: dbTransaction.note || dbTransaction.notes,
  discount: dbTransaction.discount,
  transportCharge: dbTransaction.transportCharge,
  roundOff: dbTransaction.roundOff,
});

const mapDbPaymentToPayment = (dbPayment: any): PaymentTransaction => ({
  id: dbPayment.id,
  billNumber: dbPayment.billNumber || "",
  customerId: dbPayment.customerId,
  customerName: dbPayment.customerName || "",
  date: dbPayment.date,
  paidDate: dbPayment.paidDate,
  amount: dbPayment.amount || 0,
  paymentMode: dbPayment.paymentMode || dbPayment.mode || "Cash",
  referenceNumber: dbPayment.referenceNumber || dbPayment.reference || "",
  status: dbPayment.status || "Paid",
  notes: dbPayment.note || dbPayment.notes,
});

const toDbCustomer = (customer: Customer, userId: string) => ({
  ...customer,
  user_id: userId,
});

const toDbItem = (item: Item, userId: string) => ({
  ...item,
  user_id: userId,
});

const toDbTransaction = (transaction: UdhaarTransaction, userId: string) => ({
  ...transaction,
  user_id: userId,
});

const toDbPayment = (payment: PaymentTransaction, userId: string) => ({
  ...payment,
  user_id: userId,
});

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();

  const [transactions, setTransactions] = useState<UdhaarTransaction[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Prevent reloading when the same user is already loaded
  const loadedUserIdRef = useRef<string | null>(null);

  // Clear all data
  const clearAllData = () => {
    setTransactions([]);
    setCustomers([]);
    setItems([]);
    setPayments([]);
    setCustomCategories([]);
  };

  // ── Load data ──────────────────────────────────────────────────────────────

  useEffect(() => {
    const uid = user?.id ?? null;

    if (!uid) {
      clearAllData();
      setLoading(false);
      return;
    }

    // Same user already loaded — skip
    if (loadedUserIdRef.current === uid) return;

    // New user: clear previous state first
    clearAllData();

    let cancelled = false;

    const loadData = async () => {
      try {
        // For demo mode, just initialize with empty arrays and finish loading
        console.log("Initializing data for demo mode");
        loadedUserIdRef.current = uid;
        setLoading(false);
      } catch (err: any) {
        if (cancelled) return;
        console.error("❌ Failed to load data:", err);
        setError(err?.message ?? "Failed to load data. Please refresh.");
        setLoading(false);
      }
    };

    // Add a small delay to prevent race conditions
    const timer = setTimeout(loadData, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [user?.id]);

  // ── Customers ──────────────────────────────────────────────────────────────

  const addCustomer = async (c: Customer): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Use localStorage for demo mode
    const newCustomer = {
      ...c,
      id: c.id || `cust_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      user_id: uid,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    
    // Save to localStorage
    const customersKey = `lumina_${uid}_customers`;
    const existingCustomers = JSON.parse(localStorage.getItem(customersKey) || '[]');
    localStorage.setItem(customersKey, JSON.stringify([newCustomer, ...existingCustomers]));
    
    setCustomers((prev) => [newCustomer, ...prev]);
  };

  const updateCustomer = async (c: Customer): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Update in localStorage for demo mode
    const customersKey = `lumina_${uid}_customers`;
    const existingCustomers = JSON.parse(localStorage.getItem(customersKey) || '[]');
    const updatedCustomers = existingCustomers.map((cust: any) => 
      cust.id === c.id ? { ...c, updated_at: new Date().toISOString() } : cust
    );
    localStorage.setItem(customersKey, JSON.stringify(updatedCustomers));
    
    setCustomers(prev => prev.map(cust => cust.id === c.id ? c : cust));
  };

  const deleteCustomer = async (id: string): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Remove from localStorage for demo mode
    const customersKey = `lumina_${uid}_customers`;
    const existingCustomers = JSON.parse(localStorage.getItem(customersKey) || '[]');
    const filteredCustomers = existingCustomers.filter((cust: any) => cust.id !== id);
    localStorage.setItem(customersKey, JSON.stringify(filteredCustomers));
    
    setCustomers(prev => prev.filter(cust => cust.id !== id));
  };

  // ── Items ─────────────────────────────────────────────────────────────────

  const addItem = async (item: Item): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Use localStorage for demo mode
    const newItem = {
      ...item,
      id: item.id || `item_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      user_id: uid,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    
    // Save to localStorage
    const itemsKey = `lumina_${uid}_items`;
    const existingItems = JSON.parse(localStorage.getItem(itemsKey) || '[]');
    localStorage.setItem(itemsKey, JSON.stringify([newItem, ...existingItems]));
    
    setItems((prev) => [newItem, ...prev]);
  };

  const updateItem = async (i: Item): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Update in localStorage for demo mode
    const itemsKey = `lumina_${uid}_items`;
    const existingItems = JSON.parse(localStorage.getItem(itemsKey) || '[]');
    const updatedItems = existingItems.map((item: any) => 
      item.id === i.id ? { ...i, updated_at: new Date().toISOString() } : item
    );
    localStorage.setItem(itemsKey, JSON.stringify(updatedItems));
    
    setItems(prev => prev.map(item => item.id === i.id ? i : item));
  };

  const deleteItem = async (id: string): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Remove from localStorage for demo mode
    const itemsKey = `lumina_${uid}_items`;
    const existingItems = JSON.parse(localStorage.getItem(itemsKey) || '[]');
    const filteredItems = existingItems.filter((item: any) => item.id !== id);
    localStorage.setItem(itemsKey, JSON.stringify(filteredItems));
    
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const deleteCategory = async (
    category: string,
    newCategory = "Others",
  ): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");

    const affected = items.filter((i) => i.category === category);

    // Update in localStorage for demo mode
    const itemsKey = `lumina_${uid}_items`;
    const existingItems = JSON.parse(localStorage.getItem(itemsKey) || '[]');
    const updatedItems = existingItems.map((item: any) =>
      item.category === category ? { ...item, category: newCategory } : item
    );
    localStorage.setItem(itemsKey, JSON.stringify(updatedItems));

    setItems((prev) =>
      prev.map((i) =>
        i.category === category ? { ...i, category: newCategory } : i,
      ),
    );

    // Also remove from the custom categories list if it was user-defined
    await removeCustomCategory(category);
  };

  // ── Transactions ───────────────────────────────────────────────────────────

  const addTransaction = async (t: UdhaarTransaction): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Use localStorage for demo mode
    const newTransaction = {
      ...t,
      id: t.id || `trans_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      user_id: uid,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    
    // Save to localStorage
    const transactionsKey = `lumina_${uid}_transactions`;
    const existingTransactions = JSON.parse(localStorage.getItem(transactionsKey) || '[]');
    localStorage.setItem(transactionsKey, JSON.stringify([newTransaction, ...existingTransactions]));
    
    setTransactions((prev) => [newTransaction, ...prev]);
  };

  const updateTransaction = async (t: UdhaarTransaction): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Update in localStorage for demo mode
    const transactionsKey = `lumina_${uid}_transactions`;
    const existingTransactions = JSON.parse(localStorage.getItem(transactionsKey) || '[]');
    const updatedTransactions = existingTransactions.map((trans: any) => 
      trans.id === t.id ? { ...t, updated_at: new Date().toISOString() } : trans
    );
    localStorage.setItem(transactionsKey, JSON.stringify(updatedTransactions));
    
    setTransactions(prev => prev.map(trans => trans.id === t.id ? t : trans));
  };

  const deleteTransaction = async (id: string): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Remove from localStorage for demo mode
    const transactionsKey = `lumina_${uid}_transactions`;
    const existingTransactions = JSON.parse(localStorage.getItem(transactionsKey) || '[]');
    const filteredTransactions = existingTransactions.filter((trans: any) => trans.id !== id);
    localStorage.setItem(transactionsKey, JSON.stringify(filteredTransactions));
    
    setTransactions(prev => prev.filter(trans => trans.id !== id));
  };

  // ── Payments ──────────────────────────────────────────────────────────────

  const addPayment = async (p: PaymentTransaction): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Use localStorage for demo mode
    const newPayment = {
      ...p,
      id: p.id || `pay_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      user_id: uid,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    
    // Save to localStorage
    const paymentsKey = `lumina_${uid}_payments`;
    const existingPayments = JSON.parse(localStorage.getItem(paymentsKey) || '[]');
    localStorage.setItem(paymentsKey, JSON.stringify([newPayment, ...existingPayments]));
    
    setPayments((prev) => [newPayment, ...prev]);
  };

  const updatePayment = async (p: PaymentTransaction): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Update in localStorage for demo mode
    const paymentsKey = `lumina_${uid}_payments`;
    const existingPayments = JSON.parse(localStorage.getItem(paymentsKey) || '[]');
    const updatedPayments = existingPayments.map((pay: any) => 
      pay.id === p.id ? { ...p, updated_at: new Date().toISOString() } : pay
    );
    localStorage.setItem(paymentsKey, JSON.stringify(updatedPayments));
    
    setPayments(prev => prev.map(payment => payment.id === p.id ? p : payment));
  };

  const deletePayment = async (id: string): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // Remove from localStorage for demo mode
    const paymentsKey = `lumina_${uid}_payments`;
    const existingPayments = JSON.parse(localStorage.getItem(paymentsKey) || '[]');
    const filteredPayments = existingPayments.filter((pay: any) => pay.id !== id);
    localStorage.setItem(paymentsKey, JSON.stringify(filteredPayments));
    
    setPayments(prev => prev.filter(payment => payment.id !== id));
  };

  // ── Custom Categories ─────────────────────────────────────────────────────

  const persistCustomCategories = async (uid: string, cats: string[]) => {
    // Always persist to user-scoped localStorage (no migration needed)
    const lsKey = `lumina_${uid}_custom_categories`;
    localStorage.setItem(lsKey, JSON.stringify(cats));
  };

  const addCustomCategory = async (name: string): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    const trimmed = name.trim();
    if (!trimmed) return;
    setCustomCategories((prev) => {
      if (prev.includes(trimmed)) return prev;
      const next = [...prev, trimmed];
      persistCustomCategories(uid, next);
      return next;
    });
  };

  const removeCustomCategory = async (name: string): Promise<void> => {
    const uid = user?.id;
    if (!uid) return;
    setCustomCategories((prev) => {
      const next = prev.filter((c) => c !== name);
      persistCustomCategories(uid, next);
      return next;
    });
  };

  // ── Provider ──────────────────────────────────────────────────────────────

  return (
    <DataContext.Provider
      value={{
        transactions,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        customers,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        items,
        addItem,
        updateItem,
        deleteItem,
        deleteCategory,
        customCategories,
        addCustomCategory,
        removeCustomCategory,
        payments,
        addPayment,
        updatePayment,
        deletePayment,
        loading,
        error,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};