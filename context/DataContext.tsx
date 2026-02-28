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
import { api, ApiError } from "../lib/apiClient";
import { useAuth } from "./AuthContext";

interface DataContextType {
  transactions: UdhaarTransaction[];
  addTransaction: (t: UdhaarTransaction) => Promise<void>;
  updateTransaction: (t: UdhaarTransaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  customers: Customer[];
  addCustomer: (c: Customer) => Promise<Customer>;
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

// Map API response to frontend types (API already returns camelCase)
function toCustomer(r: any): Customer {
  return {
    id: r.id,
    name: r.name,
    email: r.email ?? "",
    mobile: r.mobile ?? "",
    balance: Number(r.balance) ?? 0,
    status: r.status ?? "active",
    lastActivity: r.lastActivity ?? new Date().toISOString(),
    address: r.address,
    notes: r.notes,
    joinDate: r.joinDate ?? new Date().toISOString(),
    organization_id: r.organization_id,
  };
}

function toItem(r: any): Item {
  return {
    id: r.id,
    name: r.name,
    code: r.code,
    hsnCode: r.hsnCode ?? "",
    price: Number(r.price) ?? 0,
    unit: (r.unit as Item["unit"]) ?? "Piece",
    category: r.category,
    description: r.description,
    createdAt: r.createdAt ?? new Date().toISOString(),
    organization_id: r.organization_id,
  };
}

function toTransaction(r: any): UdhaarTransaction {
  return {
    id: r.id,
    customerId: r.customerId,
    customerName: r.customerName ?? "",
    billNumber: r.billNumber ?? "",
    date: typeof r.date === "string" ? r.date.split("T")[0] : r.date,
    paidDate: r.paidDate ? r.paidDate.split("T")[0] : undefined,
    dueDate: typeof r.dueDate === "string" ? r.dueDate.split("T")[0] : r.dueDate,
    amount: Number(r.amount) ?? 0,
    status: (r.status as UdhaarTransaction["status"]) ?? "Unpaid",
    category: (r.category as UdhaarTransaction["category"]) ?? "Mixed",
    items: r.items ?? [],
    notes: r.notes,
    discount: Number(r.discount) ?? 0,
    transportCharge: Number(r.transportCharge) ?? 0,
    roundOff: Number(r.roundOff) ?? 0,
  };
}

function toPayment(r: any): PaymentTransaction {
  return {
    id: r.id,
    billNumber: r.billNumber ?? "",
    customerId: r.customerId,
    customerName: r.customerName ?? "",
    date: typeof r.date === "string" ? r.date.split("T")[0] : r.date,
    paidDate: r.paidDate ? r.paidDate.split("T")[0] : undefined,
    amount: Number(r.amount) ?? 0,
    paymentMode: (r.paymentMode as PaymentTransaction["paymentMode"]) ?? "Cash",
    referenceNumber: r.referenceNumber ?? "",
    status: (r.status as PaymentTransaction["status"]) ?? "Paid",
    notes: r.notes,
  };
}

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

  const loadedUserIdRef = useRef<string | null>(null);

  const clearAllData = () => {
    setTransactions([]);
    setCustomers([]);
    setItems([]);
    setPayments([]);
    setCustomCategories([]);
  };

  // Load data from API when user is set
  useEffect(() => {
    const uid = user?.id ?? null;

    if (!uid) {
      clearAllData();
      setLoading(false);
      return;
    }

    if (loadedUserIdRef.current === uid) return;

    clearAllData();
    loadedUserIdRef.current = uid;
    setError(null);
    setLoading(true);

    let cancelled = false;

    (async () => {
      try {
        const [customersRes, itemsRes, transactionsRes, paymentsRes, settingsRes] = await Promise.all([
          api.customers.list(),
          api.items.list(),
          api.transactions.list(),
          api.payments.list(),
          api.settings.get(),
        ]);

        if (cancelled) return;

        setCustomers(Array.isArray(customersRes) ? customersRes.map(toCustomer) : []);
        setItems(Array.isArray(itemsRes) ? itemsRes.map(toItem) : []);
        setTransactions(Array.isArray(transactionsRes) ? transactionsRes.map(toTransaction) : []);
        setPayments(Array.isArray(paymentsRes) ? paymentsRes.map(toPayment) : []);
        setCustomCategories(Array.isArray(settingsRes?.customCategories) ? settingsRes.customCategories : []);
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof ApiError ? err.message : "Failed to load data. Please refresh.";
        setError(message);
        console.error("Failed to load data:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const addCustomer = async (c: Customer): Promise<Customer> => {
    if (!user?.id) throw new Error("Not authenticated");
    const payload = {
      id: c.id || undefined,
      name: c.name,
      email: c.email || undefined,
      mobile: c.mobile || "",
      balance: c.balance ?? 0,
      status: c.status || "active",
      lastActivity: c.lastActivity,
      address: c.address,
      notes: c.notes,
      joinDate: c.joinDate,
    };
    const created = await api.customers.create(payload);
    const customer = toCustomer(created);
    setCustomers((prev) => [customer, ...prev]);
    return customer;
  };

  const updateCustomer = async (c: Customer): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    const payload = {
      name: c.name,
      email: c.email,
      mobile: c.mobile,
      balance: c.balance,
      status: c.status,
      address: c.address,
      notes: c.notes,
      lastActivity: c.lastActivity,
      joinDate: c.joinDate,
    };
    const updated = await api.customers.update(c.id, payload);
    setCustomers((prev) => prev.map((cust) => (cust.id === c.id ? toCustomer(updated) : cust)));
  };

  const deleteCustomer = async (id: string): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    await api.customers.delete(id);
    setCustomers((prev) => prev.filter((cust) => cust.id !== id));
  };

  const addItem = async (item: Item): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    const payload = {
      id: item.id || undefined,
      name: item.name,
      code: item.code,
      hsnCode: item.hsnCode || undefined,
      price: item.price ?? 0,
      unit: item.unit || "Piece",
      category: item.category || "Others",
      description: item.description,
    };
    const created = await api.items.create(payload);
    setItems((prev) => [toItem(created), ...prev]);
  };

  const updateItem = async (i: Item): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    const payload = {
      name: i.name,
      code: i.code,
      hsnCode: i.hsnCode,
      price: i.price,
      unit: i.unit,
      category: i.category,
      description: i.description,
    };
    const updated = await api.items.update(i.id, payload);
    setItems((prev) => prev.map((item) => (item.id === i.id ? toItem(updated) : item)));
  };

  const deleteItem = async (id: string): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    await api.items.delete(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const deleteCategory = async (
    category: string,
    newCategory = "Others"
  ): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    const affected = items.filter((i) => i.category === category);
    for (const item of affected) {
      await api.items.update(item.id, { ...item, category: newCategory });
    }
    setItems((prev) =>
      prev.map((i) => (i.category === category ? { ...i, category: newCategory } : i))
    );
    if (customCategories.includes(category)) {
      const next = customCategories.filter((c) => c !== category);
      setCustomCategories(next);
      await api.settings.update({ customCategories: next });
    }
  };

  const addTransaction = async (t: UdhaarTransaction): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    const payload = {
      id: t.id || undefined,
      customerId: t.customerId,
      customerName: t.customerName,
      billNumber: t.billNumber,
      date: t.date,
      paidDate: t.paidDate,
      dueDate: t.dueDate,
      amount: t.amount ?? 0,
      status: t.status || "Unpaid",
      category: t.category || "Mixed",
      items: (t.items ?? []).map((bi) => ({
        itemId: bi.itemId,
        name: bi.name,
        quantity: bi.quantity,
        unit: bi.unit,
        rate: bi.rate,
        amount: bi.amount,
      })),
      notes: t.notes,
      discount: t.discount ?? 0,
      transportCharge: t.transportCharge ?? 0,
      roundOff: t.roundOff ?? 0,
    };
    const created = await api.transactions.create(payload);
    setTransactions((prev) => [toTransaction(created), ...prev]);
  };

  const updateTransaction = async (t: UdhaarTransaction): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    const payload = {
      customerId: t.customerId,
      customerName: t.customerName,
      billNumber: t.billNumber,
      date: t.date,
      paidDate: t.paidDate,
      dueDate: t.dueDate,
      amount: t.amount,
      status: t.status,
      category: t.category,
      items: (t.items ?? []).map((bi) => ({
        itemId: bi.itemId,
        name: bi.name,
        quantity: bi.quantity,
        unit: bi.unit,
        rate: bi.rate,
        amount: bi.amount,
      })),
      notes: t.notes,
      discount: t.discount ?? 0,
      transportCharge: t.transportCharge ?? 0,
      roundOff: t.roundOff ?? 0,
    };
    const updated = await api.transactions.update(t.id, payload);
    setTransactions((prev) =>
      prev.map((tr) => (tr.id === t.id ? toTransaction(updated) : tr))
    );
  };

  const deleteTransaction = async (id: string): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    await api.transactions.delete(id);
    setTransactions((prev) => prev.filter((tr) => tr.id !== id));
  };

  const addPayment = async (p: PaymentTransaction): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    const payload = {
      id: p.id || undefined,
      billNumber: p.billNumber || "",
      customerId: p.customerId,
      customerName: p.customerName,
      date: p.date,
      paidDate: p.paidDate,
      amount: p.amount ?? 0,
      paymentMode: p.paymentMode || "Cash",
      referenceNumber: p.referenceNumber || "",
      status: p.status || "Paid",
      notes: p.notes,
    };
    const created = await api.payments.create(payload);
    setPayments((prev) => [toPayment(created), ...prev]);
  };

  const updatePayment = async (p: PaymentTransaction): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    const payload = {
      billNumber: p.billNumber,
      customerId: p.customerId,
      customerName: p.customerName,
      date: p.date,
      paidDate: p.paidDate,
      amount: p.amount,
      paymentMode: p.paymentMode,
      referenceNumber: p.referenceNumber,
      status: p.status,
      notes: p.notes,
    };
    const updated = await api.payments.update(p.id, payload);
    setPayments((prev) =>
      prev.map((pay) => (pay.id === p.id ? toPayment(updated) : pay))
    );
  };

  const deletePayment = async (id: string): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    await api.payments.delete(id);
    setPayments((prev) => prev.filter((pay) => pay.id !== id));
  };

  const addCustomCategory = async (name: string): Promise<void> => {
    if (!user?.id) throw new Error("Not authenticated");
    const trimmed = name.trim();
    if (!trimmed) return;
    const next = customCategories.includes(trimmed)
      ? customCategories
      : [...customCategories, trimmed];
    setCustomCategories(next);
    await api.settings.update({ customCategories: next });
  };

  const removeCustomCategory = async (name: string): Promise<void> => {
    if (!user?.id) return;
    const next = customCategories.filter((c) => c !== name);
    setCustomCategories(next);
    await api.settings.update({ customCategories: next });
  };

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
