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
import { supabase } from "../lib/supabase";
import { customerOperations } from "../services/dataService";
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

  // Custom categories: user-defined, persisted in Supabase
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

  // ── Mapper: DB row → App type ────────────────────────────────────────────

  const mapDbCustomerToCustomer = (r: any): Customer => ({
    id: r.id,
    name: r.name,
    email: r.email ?? "",
    mobile: r.mobile,
    balance:
      typeof r.balance === "number" ? r.balance : parseFloat(r.balance ?? "0"),
    status: r.status,
    lastActivity: r.last_activity,
    address: r.address ?? "",
    notes: r.notes ?? "",
    joinDate: r.join_date,
    organization_id: r.organization_id,
  });

  const mapDbItemToItem = (r: any): Item => ({
    id: r.id,
    name: r.name,
    code: r.code,
    hsnCode: r.hsn_code,
    price: r.price,
    unit: r.unit,
    category: r.category,
    description: r.description,
    createdAt: r.created_at,
    organization_id: r.organization_id,
  });

  const mapDbTransactionToTransaction = (
    r: any,
    billMap: Map<string, any[]>,
  ): UdhaarTransaction => ({
    id: r.id,
    customerId: r.customer_id,
    customerName: r.customer_name,
    billNumber: r.bill_number,
    date: r.date,
    paidDate: r.paid_date ?? undefined,
    dueDate: r.due_date,
    amount:
      typeof r.amount === "number" ? r.amount : parseFloat(r.amount ?? "0"),
    status: r.status,
    category: r.category,
    notes: r.notes ?? undefined,
    discount: r.discount ?? undefined,
    transportCharge: r.transport_charge ?? undefined,
    roundOff: r.round_off ?? undefined,
    items: (billMap.get(r.id) || []).map((bi: any) => ({
      id: bi.id,
      itemId: bi.item_id,
      name: bi.name,
      quantity:
        typeof bi.quantity === "number"
          ? bi.quantity
          : parseFloat(bi.quantity ?? "0"),
      unit: bi.unit,
      rate: typeof bi.rate === "number" ? bi.rate : parseFloat(bi.rate ?? "0"),
      amount:
        typeof bi.amount === "number"
          ? bi.amount
          : parseFloat(bi.amount ?? "0"),
    })),
  });

  const mapDbPaymentToPayment = (r: any): PaymentTransaction => ({
    id: r.id,
    billNumber: r.bill_number,
    customerId: r.customer_id,
    customerName: r.customer_name,
    date: r.date,
    paidDate: r.paid_date ?? undefined,
    amount:
      typeof r.amount === "number" ? r.amount : parseFloat(r.amount ?? "0"),
    paymentMode: r.payment_mode,
    referenceNumber: r.reference_number,
    status: r.status,
    notes: r.notes ?? undefined,
  });

  // ── Mapper: App type → DB insert payload ─────────────────────────────────

  const toDbTransaction = (
    t: UdhaarTransaction,
    uid: string,
    orgId: string | null,
  ) => ({
    customer_id: t.customerId,
    customer_name: t.customerName,
    bill_number: t.billNumber,
    date: t.date,
    paid_date: t.paidDate ?? null,
    due_date: t.dueDate,
    amount: t.amount,
    status: t.status,
    category: t.category,
    notes: t.notes ?? null,
    discount: t.discount ?? 0,
    transport_charge: t.transportCharge ?? 0,
    round_off: t.roundOff ?? 0,
    user_id: uid,
    organization_id: orgId,
  });

  const toDbCustomer = (c: Customer, uid: string) => ({
    name: c.name,
    email: c.email || null,
    mobile: c.mobile,
    balance: c.balance,
    status: c.status,
    last_activity: c.lastActivity || null,
    address: c.address || null,
    notes: c.notes || null,
    join_date: c.joinDate || null,
    user_id: uid,
    organization_id: c.organization_id || null,
  });

  const toDbItem = (i: Item, uid: string) => ({
    name: i.name,
    code: i.code,
    hsn_code: i.hsnCode,
    price: i.price,
    unit: i.unit,
    category: i.category,
    description: i.description ?? null,
    user_id: uid,
    organization_id: i.organization_id || null,
  });

  const toDbPayment = (
    p: PaymentTransaction,
    uid: string,
    orgId: string | null,
  ) => ({
    bill_number: p.billNumber,
    customer_id: p.customerId,
    customer_name: p.customerName,
    date: p.date,
    paid_date: p.paidDate ?? null,
    amount: p.amount,
    payment_mode: p.paymentMode,
    reference_number: p.referenceNumber,
    status: p.status,
    notes: p.notes ?? null,
    user_id: uid,
    organization_id: orgId,
  });

  // ── Wipe in-memory state (called on logout / user change) ─────────────────

  const clearAllData = () => {
    setTransactions([]);
    setCustomers([]);
    setItems([]);
    setPayments([]);
    setCustomCategories([]);
    setError(null);
    loadedUserIdRef.current = null;
    // Note: we intentionally do NOT clear the lumina_${uid}_custom_categories
    // localStorage key here — it should persist across logouts for the same user.
  };

  // ── Load all data from Supabase for the current user ─────────────────────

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
      setLoading(true);
      setError(null);

      try {
        const [
          transactionsRes,
          customersRes,
          itemsRes,
          paymentsRes,
          billItemsRes,
        ] = await Promise.all([
          supabase.from("udhaar_transactions").select("*").eq("user_id", uid),
          supabase.from("customers").select("*").eq("user_id", uid),
          supabase.from("items").select("*").eq("user_id", uid),
          supabase.from("payment_transactions").select("*").eq("user_id", uid),
          supabase.from("bill_items").select("*").eq("user_id", uid),
        ]);

        if (cancelled) return;

        // Surface the first Supabase error if any
        const firstError =
          transactionsRes.error ||
          customersRes.error ||
          itemsRes.error ||
          paymentsRes.error ||
          billItemsRes.error;

        if (firstError) throw firstError;

        const billMap = new Map<string, any[]>();
        for (const bi of billItemsRes.data ?? []) {
          const key: string = bi.udhaar_transaction_id;
          if (!billMap.has(key)) billMap.set(key, []);
          billMap.get(key)!.push(bi);
        }

        setTransactions(
          (transactionsRes.data ?? []).map((r) =>
            mapDbTransactionToTransaction(r, billMap),
          ),
        );
        // Load customers from both Supabase and localStorage for demo mode
        const supabaseCustomers = (customersRes.data ?? []).map(mapDbCustomerToCustomer);
        const currentUid = user?.id;
        if (currentUid) {
          const customersKey = `lumina_${currentUid}_customers`;
          const localCustomers = JSON.parse(localStorage.getItem(customersKey) || '[]');
          setCustomers([...localCustomers, ...supabaseCustomers]);
        } else {
          setCustomers(supabaseCustomers);
        }
        setItems((itemsRes.data ?? []).map(mapDbItemToItem));
        setPayments((paymentsRes.data ?? []).map(mapDbPaymentToPayment));

        // Load user-defined custom categories
        // Primary: user-scoped localStorage (immediate, no migration needed)
        // Secondary: Supabase users.custom_categories if column exists
        const lsKey = `lumina_${uid}_custom_categories`;
        const lsRaw = localStorage.getItem(lsKey);
        if (lsRaw) {
          try {
            const parsed = JSON.parse(lsRaw);
            if (Array.isArray(parsed)) setCustomCategories(parsed);
          } catch {}
        } else {
          // Try Supabase fallback (works once migration is applied)
          const { data: userRow } = await supabase
            .from("users")
            .select("custom_categories")
            .eq("id", uid)
            .maybeSingle();
          if (
            userRow?.custom_categories &&
            Array.isArray(userRow.custom_categories)
          ) {
            const cats = userRow.custom_categories as string[];
            setCustomCategories(cats);
            // Sync to localStorage for next load
            localStorage.setItem(lsKey, JSON.stringify(cats));
          } else {
            setCustomCategories([]);
          }
        }

        loadedUserIdRef.current = uid;
        console.info("✅ Data loaded from Supabase for user:", uid);
      } catch (err: any) {
        if (cancelled) return;
        console.error("❌ Failed to load data from Supabase:", err);
        setError(err?.message ?? "Failed to load data. Please refresh.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // ── Ensure data is wiped when user?.id becomes undefined (logout) ─────────

  useEffect(() => {
    if (!user?.id && loadedUserIdRef.current !== null) {
      clearAllData();
    }
  }, [user?.id]);

  // ── Transactions ──────────────────────────────────────────────────────────

  const addTransaction = async (t: UdhaarTransaction): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");

    const orgId =
      customers.find((c) => c.id === t.customerId)?.organization_id ?? null;

    const { data, error } = await supabase
      .from("udhaar_transactions")
      .insert(toDbTransaction(t, uid, orgId))
      .select()
      .single();

    if (error) throw error;

    if (t.items && t.items.length > 0) {
      const billRows = t.items.map((bi) => ({
        udhaar_transaction_id: data.id,
        item_id: bi.itemId,
        name: bi.name,
        quantity: bi.quantity,
        unit: bi.unit,
        rate: bi.rate,
        amount: bi.amount,
        user_id: uid,
        organization_id: orgId,
      }));
      const { error: billError } = await supabase
        .from("bill_items")
        .insert(billRows);
      if (billError) throw billError;
    }

    // Re-fetch bill items so the local state is accurate
    const { data: billItems, error: billFetchError } = await supabase
      .from("bill_items")
      .select("*")
      .eq("user_id", uid)
      .eq("udhaar_transaction_id", data.id);
    if (billFetchError) throw billFetchError;

    const billMap = new Map<string, any[]>([[data.id, billItems ?? []]]);
    setTransactions((prev) => [
      mapDbTransactionToTransaction(data, billMap),
      ...prev,
    ]);
  };

  const updateTransaction = async (
    updated: UdhaarTransaction,
  ): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");

    // Fetch org_id from the existing row (it may differ from client-side view)
    const { data: existing, error: fetchError } = await supabase
      .from("udhaar_transactions")
      .select("organization_id")
      .eq("id", updated.id)
      .eq("user_id", uid)
      .single();

    if (fetchError || !existing)
      throw fetchError ?? new Error("Transaction not found");

    const orgId = existing.organization_id;

    const { data, error } = await supabase
      .from("udhaar_transactions")
      .update(toDbTransaction(updated, uid, orgId))
      .eq("id", updated.id)
      .eq("user_id", uid)
      .select()
      .single();

    if (error) throw error;

    if (updated.items && updated.items.length > 0) {
      // Replace all bill items
      const { error: delErr } = await supabase
        .from("bill_items")
        .delete()
        .eq("udhaar_transaction_id", updated.id)
        .eq("user_id", uid);
      if (delErr) throw delErr;

      const billRows = updated.items.map((bi) => ({
        udhaar_transaction_id: updated.id,
        item_id: bi.itemId,
        name: bi.name,
        quantity: bi.quantity,
        unit: bi.unit,
        rate: bi.rate,
        amount: bi.amount,
        user_id: uid,
        organization_id: orgId,
      }));
      const { error: insErr } = await supabase
        .from("bill_items")
        .insert(billRows);
      if (insErr) throw insErr;
    }

    // Re-fetch to get fresh bill items
    const { data: billItems, error: billFetchErr } = await supabase
      .from("bill_items")
      .select("*")
      .eq("user_id", uid)
      .eq("udhaar_transaction_id", updated.id);
    if (billFetchErr) throw billFetchErr;

    const billMap = new Map<string, any[]>([[updated.id, billItems ?? []]]);
    const mapped = mapDbTransactionToTransaction(data, billMap);
    setTransactions((prev) =>
      prev.map((t) => (t.id === updated.id ? mapped : t)),
    );
  };

  const deleteTransaction = async (id: string): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");

    // Delete associated bill items first
    const { error: billDelErr } = await supabase
      .from("bill_items")
      .delete()
      .eq("udhaar_transaction_id", id)
      .eq("user_id", uid);
    if (billDelErr) throw billDelErr;

    const { error } = await supabase
      .from("udhaar_transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", uid);
    if (error) throw error;

    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  // ── Customers ─────────────────────────────────────────────────────────────

  const addCustomer = async (c: Customer): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // TEMPORARY: Use in-memory/localStorage for demo mode
    const newCustomer = {
      ...c,
      id: c.id || `cust_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      user_id: uid,
      organization_id: c.organization_id || uid,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    
    // Save to localStorage
    const customersKey = `lumina_${uid}_customers`;
    const existingCustomers = JSON.parse(localStorage.getItem(customersKey) || '[]');
    localStorage.setItem(customersKey, JSON.stringify([newCustomer, ...existingCustomers]));
    
    setCustomers((prev) => [newCustomer, ...prev]);
  };

  const updateCustomer = async (updated: Customer): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // TEMPORARY: Use in-memory/localStorage for demo mode
    const customersKey = `lumina_${uid}_customers`;
    const existingCustomers = JSON.parse(localStorage.getItem(customersKey) || '[]');
    const updatedCustomers = existingCustomers.map((c: any) =>
      c.id === updated.id ? { ...c, ...updated, updated_at: new Date().toISOString() } : c
    );
    localStorage.setItem(customersKey, JSON.stringify(updatedCustomers));
    
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === updated.id ? { ...c, ...updated, updated_at: new Date().toISOString() } : c,
      ),
    );
  };

  const deleteCustomer = async (id: string): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // TEMPORARY: Use in-memory/localStorage for demo mode
    const customersKey = `lumina_${uid}_customers`;
    const existingCustomers = JSON.parse(localStorage.getItem(customersKey) || '[]');
    const updatedCustomers = existingCustomers.filter((c: any) => c.id !== id);
    localStorage.setItem(customersKey, JSON.stringify(updatedCustomers));
    
    setCustomers((prev) => prev.filter((c) => c.id !== id));
  };

  // ── Items ─────────────────────────────────────────────────────────────────

  const addItem = async (i: Item): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // TEMPORARY: Use in-memory/localStorage for demo mode
    const newItem = {
      ...i,
      id: i.id || `item_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      user_id: uid,
      organization_id: i.organization_id || uid,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    
    // Save to localStorage
    const itemsKey = `lumina_${uid}_items`;
    const existingItems = JSON.parse(localStorage.getItem(itemsKey) || '[]');
    localStorage.setItem(itemsKey, JSON.stringify([newItem, ...existingItems]));
    
    setItems((prev) => [newItem, ...prev]);
  };

  const updateItem = async (updated: Item): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // TEMPORARY: Use in-memory/localStorage for demo mode
    const itemsKey = `lumina_${uid}_items`;
    const existingItems = JSON.parse(localStorage.getItem(itemsKey) || '[]');
    const updatedItems = existingItems.map((i: any) =>
      i.id === updated.id ? { ...i, ...updated, updated_at: new Date().toISOString() } : i
    );
    localStorage.setItem(itemsKey, JSON.stringify(updatedItems));
    
    setItems((prev) =>
      prev.map((i) => (i.id === updated.id ? { ...i, ...updated, updated_at: new Date().toISOString() } : i)),
    );
  };

  const deleteItem = async (id: string): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");
    
    // TEMPORARY: Use in-memory/localStorage for demo mode
    const itemsKey = `lumina_${uid}_items`;
    const existingItems = JSON.parse(localStorage.getItem(itemsKey) || '[]');
    const updatedItems = existingItems.filter((i: any) => i.id !== id);
    localStorage.setItem(itemsKey, JSON.stringify(updatedItems));
    
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const deleteCategory = async (
    category: string,
    newCategory = "Others",
  ): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");

    const affected = items.filter((i) => i.category === category);

    for (const item of affected) {
      const updated = { ...item, category: newCategory };
      const { error } = await supabase
        .from("items")
        .update(toDbItem(updated, uid))
        .eq("id", item.id)
        .eq("user_id", uid);
      if (error) throw error;
    }

    setItems((prev) =>
      prev.map((i) =>
        i.category === category ? { ...i, category: newCategory } : i,
      ),
    );

    // Also remove from the custom categories list if it was user-defined
    await removeCustomCategory(category);
  };

  // ── Custom Categories ─────────────────────────────────────────────────────

  const persistCustomCategories = async (uid: string, cats: string[]) => {
    // Always persist to user-scoped localStorage (no migration needed)
    const lsKey = `lumina_${uid}_custom_categories`;
    localStorage.setItem(lsKey, JSON.stringify(cats));
    // Best-effort persist to Supabase (works once migration 025 is applied)
    await supabase
      .from("users")
      .update({ custom_categories: cats })
      .eq("id", uid);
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

  // ── Payments ──────────────────────────────────────────────────────────────

  const addPayment = async (p: PaymentTransaction): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");

    const orgId =
      customers.find((c) => c.id === p.customerId)?.organization_id ?? null;

    const { data, error } = await supabase
      .from("payment_transactions")
      .insert(toDbPayment(p, uid, orgId))
      .select()
      .single();

    if (error) throw error;
    setPayments((prev) => [mapDbPaymentToPayment(data), ...prev]);
  };

  const updatePayment = async (updated: PaymentTransaction): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");

    const orgId =
      customers.find((c) => c.id === updated.customerId)?.organization_id ??
      null;

    const { data, error } = await supabase
      .from("payment_transactions")
      .update(toDbPayment(updated, uid, orgId))
      .eq("id", updated.id)
      .eq("user_id", uid)
      .select()
      .single();

    if (error) throw error;
    setPayments((prev) =>
      prev.map((p) => (p.id === updated.id ? mapDbPaymentToPayment(data) : p)),
    );
  };

  const deletePayment = async (id: string): Promise<void> => {
    const uid = user?.id;
    if (!uid) throw new Error("Not authenticated");

    const { error } = await supabase
      .from("payment_transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", uid);

    if (error) throw error;
    setPayments((prev) => prev.filter((p) => p.id !== id));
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

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
};
