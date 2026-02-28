import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  UdhaarTransaction,
  Customer,
  Item,
  BillItem,
  ItemCategory,
} from "../../types";
import { useData } from "../../context/DataContext";
import { Icon } from "../ui/Icon";
import { useToast } from "../../context/ToastContext";
import { BillPrintTemplate } from "../Printing/BillPrintTemplate";

// Helper to format Date object to local YYYY-MM-DDTHH:mm for datetime-local input
const formatToLocalDatetime = (dateInput: string | Date | undefined) => {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "";
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

// Helper to format Date object to YYYY-MM-DD for date input
const formatDateForInput = (dateInput: string | Date | undefined) => {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
};

// Reusing highlighted text component
const HighlightedText: React.FC<{ text: string; highlight: string }> = ({
  text,
  highlight,
}) => {
  if (!highlight.trim()) {
    return <span>{text}</span>;
  }
  const parts = text.split(new RegExp(`(${highlight})`, "gi"));
  return (
    <span>
      {parts.map((part, i) =>
        part.toLowerCase() === highlight.toLowerCase() ? (
          <mark
            key={i}
            className="bg-yellow-200 text-slate-900 rounded-sm px-0.5"
          >
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </span>
  );
};

interface UdhaarManagementProps {
  onNavigate?: (view: string) => void;
  initialSearch?: string;
}

export const UdhaarManagement: React.FC<UdhaarManagementProps> = ({
  onNavigate,
  initialSearch,
}) => {
  const { addToast } = useToast();
  const {
    transactions,
    customers,
    items,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addCustomer,
  } = useData();

  // State
  const [statusFilter, setStatusFilter] = useState<
    "All Entries" | "Paid" | "Unpaid"
  >("All Entries");
  const [categoryFilter, setCategoryFilter] = useState<
    "All Categories" | ItemCategory
  >("All Categories");
  const [searchQuery, setSearchQuery] = useState("");

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  // Sorting State
  const [sortConfig, setSortConfig] = useState<{
    key: keyof UdhaarTransaction;
    direction: "asc" | "desc";
  } | null>(null);

  // Modals
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [discardModalOpen, setDiscardModalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importInProgress, setImportInProgress] = useState(false);
  const [importResult, setImportResult] = useState<{
    imported: number;
    failed: number;
    errors: string[];
  } | null>(null);

  // Export State
  const [exportFilters, setExportFilters] = useState({
    startDate: "",
    endDate: "",
    status: "All",
    category: "All",
  });

  // Print State
  const [transactionToPrint, setTransactionToPrint] =
    useState<UdhaarTransaction | null>(null);

  // Sidebar Search State
  const [itemSearch, setItemSearch] = useState("");
  const [itemCategoryFilter, setItemCategoryFilter] = useState<
    "All Categories" | ItemCategory
  >("All Categories");

  // Customer Selection State (for Edit Modal)
  const [customerSearch, setCustomerSearch] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const customerRef = useRef<HTMLDivElement>(null);

  const [currentTransaction, setCurrentTransaction] =
    useState<UdhaarTransaction | null>(null);
  const [formData, setFormData] = useState<Partial<UdhaarTransaction>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Deep link initialization
  useEffect(() => {
    if (initialSearch) {
      setSearchQuery(initialSearch);
    }
  }, [initialSearch]);

  // Scroll Lock Effect
  useEffect(() => {
    if (
      viewModalOpen ||
      editModalOpen ||
      deleteModalOpen ||
      discardModalOpen ||
      isExportModalOpen ||
      isImportModalOpen
    ) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [
    viewModalOpen,
    editModalOpen,
    deleteModalOpen,
    discardModalOpen,
    isExportModalOpen,
  ]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, categoryFilter, searchQuery]);

  // Handle outside click for customer picker in modal
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        customerRef.current &&
        !customerRef.current.contains(event.target as Node)
      ) {
        setShowCustomerDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Derived Summary Metrics
  const summaryMetrics = useMemo(() => {
    const totalCount = transactions.length;
    // Total Amount Outstanding (Unpaid)
    const notPaidAmount = transactions
      .filter((t) => t.status === "Unpaid")
      .reduce((sum, t) => sum + t.amount, 0);

    // Total Amount Paid
    const paidAmount = transactions
      .filter((t) => t.status === "Paid")
      .reduce((sum, t) => sum + t.amount, 0);

    // Overdue Calculation (Unpaid + Due date passed)
    const today = new Date();
    const overdueAmount = transactions
      .filter((t) => {
        const due = new Date(t.dueDate);
        return t.status === "Unpaid" && due < today;
      })
      .reduce((sum, t) => sum + t.amount, 0);

    return { totalCount, notPaidAmount, paidAmount, overdueAmount };
  }, [transactions]);

  // Filtering Logic for Transactions
  const filteredTransactions = useMemo(() => {
    let result = transactions;

    if (statusFilter !== "All Entries") {
      result = result.filter((t) => t.status === statusFilter);
    }

    if (categoryFilter !== "All Categories") {
      result = result.filter((t) => t.category === categoryFilter);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.billNumber.toLowerCase().includes(q) ||
          t.customerName.toLowerCase().includes(q),
      );
    }

    if (sortConfig) {
      result = [...result].sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key])
          return sortConfig.direction === "asc" ? -1 : 1;
        if (a[sortConfig.key] > b[sortConfig.key])
          return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [transactions, statusFilter, categoryFilter, searchQuery, sortConfig]);

  // Filtering Logic for Items Sidebar
  const filteredItems = useMemo(() => {
    let result = items;
    if (itemCategoryFilter !== "All Categories") {
      result = result.filter((i) => i.category === itemCategoryFilter);
    }
    if (itemSearch) {
      const q = itemSearch.toLowerCase();
      result = result.filter(
        (i) =>
          i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q),
      );
    }
    return result;
  }, [itemCategoryFilter, itemSearch, items]);

  const filteredCustomers = useMemo(() => {
    if (!customerSearch) return [];
    const q = customerSearch.toLowerCase();
    return customers
      .filter((c) => c.name.toLowerCase().includes(q) || c.mobile.includes(q))
      .slice(0, 5);
  }, [customerSearch, customers]);

  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const totalPages = Math.ceil(filteredTransactions.length / pageSize);

  // Formatting helpers
  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(val);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  const formatDateTime = (date: string) =>
    new Date(date).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  // Helper to get customer mobile
  const getCustomerMobile = (customerId: string) => {
    const cust = customers.find((c) => c.id === customerId);
    return cust ? cust.mobile : "";
  };

  // Due Date Status Helper
  const getDueDateStatus = (dueDate: string, status: string) => {
    if (status === "Paid") return "text-slate-600 dark:text-slate-400";
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return "text-red-600 font-bold";
    if (diffDays <= 3) return "text-orange-500 font-medium";
    return "text-slate-600 dark:text-slate-400";
  };

  // Helper to get sort icon for column headers
  const getSortIcon = (columnKey: keyof UdhaarTransaction) => {
    if (!sortConfig || sortConfig.key !== columnKey) {
      return (
        <Icon name="chevrons-up-down" size={14} className="text-slate-400" />
      );
    }
    return sortConfig.direction === "asc" ? (
      <Icon name="chevron-up" size={14} className="text-primary-600" />
    ) : (
      <Icon name="chevron-down" size={14} className="text-primary-600" />
    );
  };

  // Handlers
  const handleSort = (key: keyof UdhaarTransaction) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === key) {
      if (sortConfig.direction === "asc") direction = "desc";
      else {
        setSortConfig(null);
        return;
      }
    }
    setSortConfig({ key, direction });
  };

  // CRUD Handlers
  const handlePrint = (t: UdhaarTransaction) => {
    setTransactionToPrint(t);
    addToast(`Preparing print for ${t.billNumber}...`, "info");
    setTimeout(() => {
      window.print();
    }, 500);
  };

  const handleEdit = (t: UdhaarTransaction) => {
    setCurrentTransaction(t);
    // Recalculate amount fresh on open so any stale stored value doesn't mislead
    const fresh = updateAmount(JSON.parse(JSON.stringify(t)));
    setFormData(fresh as Partial<UdhaarTransaction>);
    setCustomerSearch("");
    setIsDirty(false);
    setEditModalOpen(true);
  };

  // Check for edit transaction ID from session storage
  useEffect(() => {
    const editTransactionId = sessionStorage.getItem("editTransactionId");
    if (editTransactionId) {
      const transactionToEdit = transactions.find(
        (t) => t.id === editTransactionId,
      );
      if (transactionToEdit) {
        handleEdit(transactionToEdit);
        // Clear the session storage
        sessionStorage.removeItem("editTransactionId");
      }
    }
  }, [transactions]);

  const handleCancelEdit = () => {
    if (isDirty) {
      setDiscardModalOpen(true);
    } else {
      setEditModalOpen(false);
    }
  };

  const confirmDiscard = () => {
    setDiscardModalOpen(false);
    setEditModalOpen(false);
    setIsDirty(false);
  };

  const handleAddNew = () => {
    if (onNavigate) {
      onNavigate("new-udhaar");
    } else {
      addToast("Navigation not available", "error");
    }
  };

  const handleDeleteConfirm = (t: UdhaarTransaction) => {
    console.log("handleDeleteConfirm called", { transaction: t });
    setCurrentTransaction(t);
    console.log("Current transaction set, opening delete modal");
    setDeleteModalOpen(true);
    console.log("Delete modal should be open now");
  };

  const handleDelete = async () => {
    console.log("handleDelete called", { currentTransaction });
    if (!currentTransaction) {
      console.error("No current transaction set for deletion");
      addToast("No transaction selected for deletion", "error");
      return;
    }

    try {
      console.log(
        "Attempting to delete transaction:",
        currentTransaction.id,
        currentTransaction.billNumber,
      );

      // Show loading state
      const originalText = `Delete`;

      await deleteTransaction(currentTransaction.id);
      console.log("Transaction deleted successfully");

      setDeleteModalOpen(false);
      setCurrentTransaction(null); // Clear the current transaction
      addToast(
        `Udhaar entry ${currentTransaction.billNumber} deleted successfully`,
        "success",
      );
    } catch (error) {
      console.error("Failed to delete transaction:", error);
      addToast("Failed to delete Udhaar entry. Please try again.", "error");
    }
  };

  const handleCustomerSelect = (customer: Customer) => {
    setIsDirty(true);
    setFormData({
      ...formData,
      customerId: customer.id,
      customerName: customer.name,
    });
    setCustomerSearch("");
    setShowCustomerDropdown(false);
  };

  const handleQuickAddCustomer = () => {
    const today = new Date().toISOString().split("T")[0];
    const newId = `CUST-${Date.now().toString().slice(-6)}`;

    const isMobile = /^\d{10}$/.test(customerSearch);

    const newCustomer: Customer = {
      id: newId,
      name: isMobile ? "New Customer" : customerSearch,
      email: "",
      mobile: isMobile ? customerSearch : "",
      balance: 0,
      status: "active",
      lastActivity: today,
      joinDate: today,
      address: "",
    };

    addCustomer(newCustomer);
    setIsDirty(true);
    setFormData({
      ...formData,
      customerId: newCustomer.id,
      customerName: newCustomer.name,
    });
    setCustomerSearch("");
    setShowCustomerDropdown(false);
    addToast(
      `New customer "${newCustomer.name}" created and selected.`,
      "success",
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    console.log("handleSave called", {
      isLoading,
      currentTransaction: !!currentTransaction,
    });

    // Prevent multiple simultaneous saves
    if (isLoading) {
      console.log("Save already in progress, ignoring");
      return;
    }

    e.preventDefault();
    setIsLoading(true);

    // Add manual reset as fallback
    const resetLoading = () => {
      console.log("Manual reset triggered");
      setIsLoading(false);
      addToast("Save operation reset. Please try again.", "warning");
    };

    // Set a timeout to reset loading if it gets stuck
    const resetTimeout = setTimeout(resetLoading, 15000); // 15 seconds

    try {
      if (!currentTransaction) {
        console.error("No current transaction to save");
        addToast("No transaction selected for saving", "error");
        clearTimeout(resetTimeout);
        setIsLoading(false);
        return;
      }

      console.log("Preparing updated transaction...");
      const updatedTransaction = {
        ...currentTransaction,
        ...formData,
      } as UdhaarTransaction;
      console.log("Updated transaction prepared:", updatedTransaction);

      // If switched to Paid but no date, set to now
      if (
        updatedTransaction.status === "Paid" &&
        !updatedTransaction.paidDate
      ) {
        updatedTransaction.paidDate = new Date().toISOString();
        console.log("Set paid date to now");
      }

      console.log("Calling updateTransaction...");
      await updateTransaction(updatedTransaction);
      console.log("updateTransaction completed successfully");

      clearTimeout(resetTimeout);
      addToast("Udhaar entry updated successfully", "success");
      setEditModalOpen(false);
      setIsDirty(false);
    } catch (error) {
      console.error("Failed to update transaction:", error);
      clearTimeout(resetTimeout);
      addToast("Failed to update Udhaar entry. Please try again.", "error");
    } finally {
      clearTimeout(resetTimeout);
      console.log("Setting isLoading to false");
      setIsLoading(false);
    }
  };

  // Manual reset function for debugging
  const manualResetLoading = () => {
    console.log("Manual reset called by user");
    setIsLoading(false);
    addToast("Loading state reset manually", "info");
  };

  const updateAmount = (data: Partial<UdhaarTransaction>) => {
    // Recalculate each item amount from quantity × rate (never trust stored amount)
    const items = (data.items || []).map((item) => ({
      ...item,
      amount: (Number(item.quantity) || 0) * (Number(item.rate) || 0),
    }));

    const subtotal = items.reduce((acc, item) => acc + item.amount, 0);

    const discount = (() => {
      const v = parseFloat(String(data.discount ?? 0));
      return Number.isFinite(v) ? v : 0;
    })();

    const transport = (() => {
      const v = parseFloat(String(data.transportCharge ?? 0));
      return Number.isFinite(v) ? v : 0;
    })();

    const roundOff = (() => {
      const v = parseFloat(String(data.roundOff ?? 0));
      return Number.isFinite(v) ? v : 0;
    })();

    const total = subtotal - discount + transport + roundOff;

    console.debug("[updateAmount]", {
      subtotal,
      discount,
      transport,
      roundOff,
      total,
    });

    return { ...data, items, amount: total };
  };

  const handleAddItemFromSidebar = (item: Item) => {
    setIsDirty(true);
    setFormData((prev) => {
      if (prev.items?.some((i) => i.itemId === item.id)) {
        addToast(`${item.name} is already added.`, "warning");
        return prev;
      }

      const newItem: BillItem = {
        id: Date.now().toString(),
        itemId: item.id,
        name: item.name,
        quantity: 1,
        unit: item.unit,
        rate: item.price,
        amount: item.price,
      };

      const newItems = [...(prev.items || []), newItem];
      return updateAmount({ ...prev, items: newItems });
    });
    addToast(`${item.name} added.`, "success");
  };

  const handleRemoveItem = (idx: number) => {
    setIsDirty(true);
    setFormData((prev) => {
      const newItems = [...(prev.items || [])];
      newItems.splice(idx, 1);
      return updateAmount({ ...prev, items: newItems });
    });
  };

  const handleItemChange = (idx: number, field: keyof BillItem, value: any) => {
    setIsDirty(true);
    setFormData((prev) => {
      const newItems = [...(prev.items || [])];
      const item = { ...newItems[idx], [field]: value };
      if (field === "quantity" || field === "rate") {
        item.amount = Math.round(
          (Number(item.quantity) || 0) * (Number(item.rate) || 0),
        );
      }
      newItems[idx] = item;
      return updateAmount({ ...prev, items: newItems });
    });
  };

  const handleExtraFieldChange = (
    field: "discount" | "transportCharge" | "roundOff",
    value: number,
  ) => {
    setIsDirty(true);
    setFormData((prev) => {
      return updateAmount({ ...prev, [field]: value });
    });
  };

  const getSubtotal = (items?: BillItem[]) => {
    return items?.reduce((acc, item) => acc + item.amount, 0) || 0;
  };

  const setSettlementToNow = () => {
    setIsDirty(true);
    setFormData({
      ...formData,
      status: "Paid",
      paidDate: new Date().toISOString(),
    });
    addToast("Settlement date set to current time.", "info");
  };

  // CSV Export Handler
  const handleApplyExport = () => {
    const { startDate, endDate, status, category } = exportFilters;
    let dataToExport = transactions;

    if (startDate)
      dataToExport = dataToExport.filter((t) => t.date >= startDate);
    if (endDate) dataToExport = dataToExport.filter((t) => t.date <= endDate);
    if (status !== "All")
      dataToExport = dataToExport.filter((t) => t.status === status);
    if (category !== "All")
      dataToExport = dataToExport.filter((t) => t.category === category);

    if (dataToExport.length === 0) {
      addToast("No data matches the export filters.", "warning");
      return;
    }

    const headers =
      "S.No,Bill No,Customer Name,Bill Date,Amount,Due Date,Status,Settled Date,Category\n";
    const rows = dataToExport
      .map(
        (t, i) =>
          `${i + 1},${t.billNumber},"${t.customerName}",${t.date},${t.amount},${t.dueDate},${t.status},${t.paidDate || "-"},${t.category}`,
      )
      .join("\n");

    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("hidden", "");
    a.setAttribute("href", url);
    a.setAttribute(
      "download",
      `udhaar_export_${new Date().toISOString().split("T")[0]}.csv`,
    );
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setIsExportModalOpen(false);
    addToast(`${dataToExport.length} entries exported to CSV.`, "success");
  };

  // Parse CSV line handling quoted fields (e.g. "Name, Inc.")
  const parseCSVLine = (line: string): string[] => {
    const out: string[] = [];
    let i = 0;
    while (i < line.length) {
      if (line[i] === '"') {
        i++;
        let field = "";
        while (i < line.length && line[i] !== '"') {
          field += line[i];
          i++;
        }
        if (line[i] === '"') i++;
        out.push(field.trim());
        if (line[i] === ",") i++;
      } else {
        let field = "";
        while (i < line.length && line[i] !== ",") {
          field += line[i];
          i++;
        }
        out.push(field.trim());
        if (line[i] === ",") i++;
      }
    }
    return out;
  };

  // Normalize date to YYYY-MM-DD
  const normalizeDate = (val: string): string => {
    if (!val || val === "-") return "";
    const d = new Date(val.trim());
    if (isNaN(d.getTime())) return "";
    return d.toISOString().split("T")[0];
  };

  const handleImportCSV = async (file: File) => {
    if (!file || !file.name.toLowerCase().endsWith(".csv")) {
      addToast("Please select a CSV file.", "warning");
      return;
    }
    setImportInProgress(true);
    setImportResult(null);
    const errors: string[] = [];
    let imported = 0;

    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        addToast("CSV has no data rows.", "warning");
        setImportInProgress(false);
        return;
      }

      const headerLine = lines[0];
      const headers = parseCSVLine(headerLine).map((h) => h.trim());
      const getCol = (row: string[], name: string): string => {
        const i = headers.findIndex(
          (h) => h.toLowerCase().replace(/\s/g, "") === name.toLowerCase().replace(/\s/g, "")
        );
        return i >= 0 && row[i] !== undefined ? String(row[i]).trim() : "";
      };
      // Also support exact export headers
      const col = (row: string[], ...names: string[]) => {
        for (const n of names) {
          const v = getCol(row, n);
          if (v) return v;
        }
        return "";
      };

      const usedBillNumbers = new Set(transactions.map((t) => t.billNumber));

      for (let r = 1; r < lines.length; r++) {
        const row = parseCSVLine(lines[r]);
        if (row.length === 0) continue;

        const customerName = col(row, "CustomerName", "Customer Name", "customername");
        const billNo = col(row, "BillNo", "Bill No", "billno");
        const billDate = col(row, "BillDate", "Bill Date", "billdate");
        const amountStr = col(row, "Amount", "amount");
        const dueDate = col(row, "DueDate", "Due Date", "duedate");
        const statusRaw = col(row, "Status", "status");
        const settledDate = col(row, "SettledDate", "Settled Date", "settleddate");
        const categoryRaw = col(row, "Category", "category");

        if (!customerName) {
          errors.push(`Row ${r + 1}: Missing customer name. Skipped.`);
          continue;
        }

        const amount = parseFloat(amountStr) || 0;
        const date = normalizeDate(billDate) || formatDateForInput(new Date());
        const due = normalizeDate(dueDate) || date;
        const status: "Paid" | "Unpaid" =
          statusRaw.toLowerCase() === "paid" ? "Paid" : "Unpaid";
        const paidDate = status === "Paid" && settledDate ? normalizeDate(settledDate) : undefined;
        const category: ItemCategory | "Mixed" =
          categoryRaw && ["Fertilizers", "Seeds", "Insecticides", "Others", "Mixed"].includes(categoryRaw)
            ? (categoryRaw as ItemCategory | "Mixed")
            : "Mixed";

        let customer = customers.find(
          (c) => c.name.trim().toLowerCase() === customerName.trim().toLowerCase()
        );
        if (!customer) {
          try {
            customer = await addCustomer({
              id: "",
              name: customerName.trim(),
              email: "",
              mobile: "",
              balance: 0,
              status: "active",
              joinDate: new Date().toISOString().split("T")[0],
            });
          } catch (e) {
            errors.push(`Row ${r + 1}: Failed to create customer "${customerName}".`);
            continue;
          }
        }

        let finalBillNo = billNo;
        if (!finalBillNo) {
          let suffix = 1;
          while (usedBillNumbers.has(`IMPORT-${suffix}`)) suffix++;
          finalBillNo = `IMPORT-${suffix}`;
          usedBillNumbers.add(finalBillNo);
        }

        try {
          await addTransaction({
            id: "",
            customerId: customer.id,
            customerName: customer.name,
            billNumber: finalBillNo,
            date,
            dueDate: due,
            amount,
            status,
            category,
            paidDate: paidDate || undefined,
            items: [],
          });
          imported++;
        } catch (e) {
          errors.push(`Row ${r + 1}: Failed to create entry for "${customerName}" (${finalBillNo}).`);
        }
      }

      setImportResult({
        imported,
        failed: errors.length,
        errors: errors.slice(0, 10),
      });
      if (imported > 0) {
        addToast(`${imported} udhaar entries imported successfully.`, "success");
      }
      if (errors.length > 0 && imported === 0) {
        addToast("Import completed with errors. No entries were imported.", "error");
      }
    } catch (e) {
      addToast("Failed to read or process the CSV file.", "error");
      setImportResult({ imported: 0, failed: 1, errors: ["Could not read file."] });
    } finally {
      setImportInProgress(false);
    }
  };

  return (
    <>
      <BillPrintTemplate transaction={transactionToPrint} />

      <div className="animate-fade-in p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6 print:hidden">
        {/* Page Header */}
        <div className="flex flex-col xl:flex-row justify-between xl:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Udhaar Entry Management
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Total Entries:{" "}
              <span className="font-semibold text-slate-900 dark:text-white">
                {summaryMetrics.totalCount}
              </span>
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-4 items-start md:items-end xl:items-center">
            <div className="flex gap-2">
              <button
                onClick={() => setIsExportModalOpen(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
              >
                <Icon name="download" size={16} />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportResult(null);
                  setIsImportModalOpen(true);
                }}
                className="flex items-center space-x-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
              >
                <Icon name="upload" size={16} />
                <span>Import CSV</span>
              </button>
              <button
                onClick={handleAddNew}
                className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors shadow-sm whitespace-nowrap"
              >
                <Icon name="plus" size={16} />
                <span>New Entry</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <select
                className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none dark:text-white"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
              >
                <option>All Entries</option>
                <option>Paid</option>
                <option>Unpaid</option>
              </select>

              <select
                className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none dark:text-white"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as any)}
              >
                <option>All Categories</option>
                <option>Fertilizers</option>
                <option>Seeds</option>
                <option>Insecticides</option>
                <option>Others</option>
              </select>
            </div>

            <div className="relative w-full md:w-80">
              <input
                type="text"
                className="w-full pl-10 pr-10 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 focus:ring-2 focus:ring-primary-500 focus:outline-none dark:text-white text-sm"
                placeholder="Search by bill number or customer name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Icon name="search" size={18} />
              </div>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <Icon name="x" size={16} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          <div className="bg-sky-50 dark:bg-sky-900/20 border border-sky-100 dark:border-sky-800 p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sky-600 dark:text-sky-400 font-medium text-sm">
                  Total Entries
                </p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {summaryMetrics.totalCount}
                </h3>
              </div>
              <div className="p-3 bg-sky-100 dark:bg-sky-800 rounded-lg text-sky-600 dark:text-sky-300">
                <Icon name="list" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800 p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-purple-600 dark:text-purple-400 font-medium text-sm">
                  Not Paid Amount
                </p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {formatCurrency(summaryMetrics.notPaidAmount)}
                </h3>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-800 rounded-lg text-purple-600 dark:text-purple-300">
                <Icon name="indian-rupee" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-emerald-600 dark:text-emerald-400 font-medium text-sm">
                  Total Paid
                </p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {formatCurrency(summaryMetrics.paidAmount)}
                </h3>
              </div>
              <div className="p-3 bg-emerald-100 dark:bg-emerald-800 rounded-lg text-emerald-600 dark:text-emerald-300">
                <Icon name="check-circle" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800 p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-orange-600 dark:text-orange-400 font-medium text-sm">
                  Pending & Overdue
                </p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {formatCurrency(summaryMetrics.overdueAmount)}
                </h3>
              </div>
              <div className="p-3 bg-orange-100 dark:bg-orange-800 rounded-lg text-orange-600 dark:text-orange-300">
                <Icon name="clock" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1400px] text-left border-collapse table-auto">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-4 w-16">S.No</th>
                  <th
                    className="px-6 py-4 w-40 cursor-pointer hover:bg-slate-100"
                    onClick={() => handleSort("billNumber")}
                  >
                    <div className="flex items-center justify-between">
                      <span>Bill No</span>
                      {getSortIcon("billNumber")}
                    </div>
                  </th>
                  <th
                    className="px-6 py-4 min-w-48 cursor-pointer hover:bg-slate-100"
                    onClick={() => handleSort("customerName")}
                  >
                    <div className="flex items-center justify-between">
                      <span>Customer Name</span>
                      {getSortIcon("customerName")}
                    </div>
                  </th>
                  <th
                    className="px-6 py-4 w-36 cursor-pointer hover:bg-slate-100"
                    onClick={() => handleSort("date")}
                  >
                    <div className="flex items-center justify-between">
                      <span>Bill Date</span>
                      {getSortIcon("date")}
                    </div>
                  </th>
                  <th
                    className="px-6 py-4 w-40 text-right cursor-pointer hover:bg-slate-100"
                    onClick={() => handleSort("amount")}
                  >
                    <div className="flex items-center justify-between">
                      <span>Amount</span>
                      {getSortIcon("amount")}
                    </div>
                  </th>
                  <th
                    className="px-6 py-4 w-36 cursor-pointer hover:bg-slate-100"
                    onClick={() => handleSort("dueDate")}
                  >
                    <div className="flex items-center justify-between">
                      <span>Due Date</span>
                      {getSortIcon("dueDate")}
                    </div>
                  </th>
                  <th
                    className="px-6 py-4 w-32 cursor-pointer hover:bg-slate-100"
                    onClick={() => handleSort("status")}
                  >
                    <div className="flex items-center justify-between">
                      <span>Status</span>
                      {getSortIcon("status")}
                    </div>
                  </th>
                  <th className="px-6 py-4 w-40">Settled Date</th>
                  <th className="px-6 py-4 w-32 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {paginatedTransactions.length > 0 ? (
                  paginatedTransactions.map((t, index) => (
                    <tr
                      key={t.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                    >
                      <td className="px-6 py-4 text-slate-500 text-sm">
                        {(currentPage - 1) * pageSize + index + 1}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                        <HighlightedText
                          text={t.billNumber}
                          highlight={searchQuery}
                        />
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">
                        <HighlightedText
                          text={t.customerName}
                          highlight={searchQuery}
                        />
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDate(t.date)}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900 dark:text-white text-right">
                        {formatCurrency(t.amount)}
                      </td>
                      <td
                        className={`px-6 py-4 whitespace-nowrap ${getDueDateStatus(t.dueDate, t.status)}`}
                      >
                        {formatDate(t.dueDate)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${t.status === "Paid" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500 text-sm whitespace-nowrap">
                        {t.paidDate ? formatDate(t.paidDate) : "-"}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center space-x-1">
                          <button
                            onClick={() => handlePrint(t)}
                            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
                          >
                            <Icon name="printer" size={16} />
                          </button>
                          <button
                            onClick={() => {
                              setCurrentTransaction(t);
                              setViewModalOpen(true);
                            }}
                            className="p-1.5 text-primary-500 hover:bg-primary-50 rounded-lg"
                          >
                            <Icon name="eye" size={16} />
                          </button>
                          <button
                            onClick={() => handleEdit(t)}
                            className="p-1.5 text-amber-500 hover:bg-amber-50 rounded-lg"
                          >
                            <Icon name="pencil" size={16} />
                          </button>
                          <button
                            onClick={() => {
                              console.log(
                                "Delete button clicked for transaction:",
                                t,
                              );
                              alert(
                                `Delete button clicked for bill #${t.billNumber}`,
                              );
                              handleDeleteConfirm(t);
                            }}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                          >
                            <Icon name="trash-2" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-6 py-12 text-center text-slate-500"
                    >
                      No entries found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="text-sm text-slate-500 dark:text-slate-400">
              Showing{" "}
              <span className="font-medium text-slate-900 dark:text-white">
                {Math.min(
                  filteredTransactions.length,
                  (currentPage - 1) * pageSize + 1,
                )}
              </span>{" "}
              to{" "}
              <span className="font-medium text-slate-900 dark:text-white">
                {Math.min(filteredTransactions.length, currentPage * pageSize)}
              </span>{" "}
              of{" "}
              <span className="font-medium text-slate-900 dark:text-white">
                {filteredTransactions.length}
              </span>{" "}
              entries
            </div>

            <div className="flex items-center space-x-2">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-sm rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500"
              >
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>

              <div className="flex rounded-md shadow-sm">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-l-md text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <div className="px-4 py-1 bg-white dark:bg-slate-800 border-t border-b border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-medium">
                  {currentPage}
                </div>
                <button
                  onClick={() =>
                    setCurrentPage(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage === totalPages || totalPages === 0}
                  className="px-3 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-r-md text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Export Modal */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
            onClick={() => setIsExportModalOpen(false)}
          />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-slide-in">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Icon name="download" size={20} className="text-primary-500" />{" "}
                Export Udhaar Data
              </h3>
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <Icon name="x" size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-500 mb-4 font-medium italic">
                Define your criteria for the CSV export.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 dark:text-white"
                    value={exportFilters.startDate}
                    onChange={(e) =>
                      setExportFilters({
                        ...exportFilters,
                        startDate: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 dark:text-white"
                    value={exportFilters.endDate}
                    onChange={(e) =>
                      setExportFilters({
                        ...exportFilters,
                        endDate: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Status
                </label>
                <select
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 dark:text-white"
                  value={exportFilters.status}
                  onChange={(e) =>
                    setExportFilters({
                      ...exportFilters,
                      status: e.target.value,
                    })
                  }
                >
                  <option value="All">All Status</option>
                  <option value="Paid">Paid Only</option>
                  <option value="Unpaid">Unpaid Only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Category
                </label>
                <select
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 dark:text-white"
                  value={exportFilters.category}
                  onChange={(e) =>
                    setExportFilters({
                      ...exportFilters,
                      category: e.target.value,
                    })
                  }
                >
                  <option value="All">All Categories</option>
                  <option value="Fertilizers">Fertilizers</option>
                  <option value="Seeds">Seeds</option>
                  <option value="Insecticides">Insecticides</option>
                  <option value="Others">Others</option>
                </select>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex justify-end gap-3">
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-600 dark:text-slate-400 font-bold text-sm hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleApplyExport}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg font-bold text-sm hover:bg-primary-700 transition-all flex items-center gap-2"
              >
                <Icon name="check" size={16} /> Apply & Download
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import CSV Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
            onClick={() => !importInProgress && setIsImportModalOpen(false)}
          />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-slide-in">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Icon name="upload" size={20} className="text-primary-500" /> Import Udhaar CSV
              </h3>
              <button
                onClick={() => !importInProgress && setIsImportModalOpen(false)}
                disabled={importInProgress}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-50"
              >
                <Icon name="x" size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Upload a CSV file with columns: <strong>Customer Name</strong>, <strong>Bill No</strong>, <strong>Bill Date</strong>, <strong>Amount</strong>, <strong>Due Date</strong>, <strong>Status</strong>, <strong>Settled Date</strong>, <strong>Category</strong>. Headers can vary (e.g. &quot;Customer Name&quot; or &quot;CustomerName&quot;). Entries are saved to your account only.
              </p>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                {importInProgress ? (
                  <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Icon name="loader-2" size={24} className="animate-spin" /> Importing…
                  </span>
                ) : (
                  <>
                    <Icon name="upload" size={32} className="text-slate-400 mb-2" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Click or drop a CSV file</span>
                  </>
                )}
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImportCSV(file);
                    e.target.value = "";
                  }}
                  disabled={importInProgress}
                />
              </label>
              {importResult && (
                <div className="rounded-lg bg-slate-100 dark:bg-slate-700/50 p-4 space-y-2 text-sm">
                  <p className="font-medium text-slate-900 dark:text-white">
                    Imported: <span className="text-primary-600">{importResult.imported}</span>
                    {importResult.failed > 0 && (
                      <> · Errors: <span className="text-red-600">{importResult.failed}</span></>
                    )}
                  </p>
                  {importResult.errors.length > 0 && (
                    <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 text-xs max-h-24 overflow-y-auto">
                      {importResult.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex justify-end">
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-600 text-slate-800 dark:text-slate-200 rounded-lg font-medium text-sm hover:bg-slate-300 dark:hover:bg-slate-500"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewModalOpen && currentTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
            onClick={() => setViewModalOpen(false)}
          />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] animate-slide-in">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Bill Details: {currentTransaction.billNumber}
              </h2>
            </div>
            <div className="p-6 overflow-y-auto">
              <div className="flex justify-between mb-6">
                <div>
                  <p className="text-sm text-slate-500">Customer</p>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {currentTransaction.customerName}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      ID: {currentTransaction.customerId}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-1">
                      <Icon name="phone" size={12} />{" "}
                      {getCustomerMobile(currentTransaction.customerId)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-500">Status</p>
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-sm font-medium mt-1 ${currentTransaction.status === "Paid" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}
                  >
                    {currentTransaction.status}
                  </span>
                  {currentTransaction.paidDate && (
                    <p className="text-xs text-slate-500 mt-2">
                      Settled on {formatDateTime(currentTransaction.paidDate)}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
                <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                  <span className="text-xs uppercase text-slate-500 font-semibold">
                    Bill Date
                  </span>
                  <div className="font-medium">
                    {formatDate(currentTransaction.date)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                  <span className="text-xs uppercase text-slate-500 font-semibold">
                    Due Date
                  </span>
                  <div
                    className={`font-medium ${getDueDateStatus(currentTransaction.dueDate, currentTransaction.status)}`}
                  >
                    {formatDate(currentTransaction.dueDate)}
                  </div>
                </div>
                {currentTransaction.paidDate && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-900/10 rounded-lg border border-emerald-100 dark:border-emerald-800/30">
                    <span className="text-xs uppercase text-emerald-600 dark:text-emerald-400 font-semibold">
                      Payment Date
                    </span>
                    <div className="font-medium text-emerald-700 dark:text-emerald-300">
                      {formatDate(currentTransaction.paidDate)}
                    </div>
                  </div>
                )}
              </div>

              <table className="w-full text-sm text-left mb-6">
                <thead className="text-xs uppercase bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-2 w-16">Sr.</th>
                    <th className="px-4 py-2">Item</th>
                    <th className="px-4 py-2 text-right">Quantity</th>
                    <th className="px-4 py-2 text-right">Price</th>
                    <th className="px-4 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {currentTransaction.items?.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-2">
                        {item.name}{" "}
                        <span className="text-xs text-slate-500">
                          ({item.unit})
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right">{item.quantity}</td>
                      <td className="px-4 py-2 text-right">
                        {formatCurrency(item.rate)}
                      </td>
                      <td className="px-4 py-2 text-right font-medium">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-2 text-right text-slate-500 dark:text-slate-400"
                    >
                      Subtotal
                    </td>
                    <td className="px-4 py-2 text-right font-medium text-slate-700 dark:text-slate-300">
                      {formatCurrency(
                        currentTransaction.items?.reduce(
                          (acc, item) => acc + item.amount,
                          0,
                        ) || 0,
                      )}
                    </td>
                  </tr>
                  {(currentTransaction.discount || 0) > 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-2 text-right text-slate-500 dark:text-slate-400"
                      >
                        Discount
                      </td>
                      <td className="px-4 py-2 text-right font-medium text-emerald-600 dark:text-emerald-400">
                        - {formatCurrency(currentTransaction.discount!)}
                      </td>
                    </tr>
                  )}
                  {(currentTransaction.transportCharge || 0) > 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-2 text-right text-slate-500 dark:text-slate-400"
                      >
                        Transport Charge
                      </td>
                      <td className="px-4 py-2 text-right font-medium text-slate-700 dark:text-slate-300">
                        + {formatCurrency(currentTransaction.transportCharge!)}
                      </td>
                    </tr>
                  )}
                  <tr className="border-t border-slate-200 dark:border-slate-600">
                    <td
                      colSpan={4}
                      className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white"
                    >
                      Final Total
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-lg text-primary-600 dark:text-primary-400">
                      {formatCurrency(currentTransaction.amount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex justify-end gap-3">
              <button
                onClick={() => setViewModalOpen(false)}
                className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => handlePrint(currentTransaction)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center gap-2"
              >
                <Icon name="printer" size={16} /> Print Bill
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
            onClick={handleCancelEdit}
          />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh] animate-slide-in">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Edit Udhaar Entry
                </h2>
                {currentTransaction && (
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Bill Number:{" "}
                    <span className="font-mono font-semibold text-primary-600 dark:text-primary-400">
                      #{currentTransaction.billNumber}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <form
              onSubmit={handleSave}
              className="flex-1 overflow-y-auto p-6 space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="relative" ref={customerRef}>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Customer
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <Icon name="search" size={16} />
                    </div>
                    <input
                      type="text"
                      className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                      placeholder={
                        formData.customerName || "Search or add customer..."
                      }
                      value={customerSearch}
                      onChange={(e) => {
                        setCustomerSearch(e.target.value);
                        setShowCustomerDropdown(true);
                      }}
                      onFocus={() => setShowCustomerDropdown(true)}
                    />
                    {showCustomerDropdown && customerSearch && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-50 max-h-48 overflow-y-auto">
                        {filteredCustomers.map((customer) => (
                          <div
                            key={customer.id}
                            onClick={() => handleCustomerSelect(customer)}
                            className="px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer border-b last:border-0"
                          >
                            <p className="font-bold text-sm text-slate-900 dark:text-white">
                              {customer.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {customer.mobile}
                            </p>
                          </div>
                        ))}
                        <div
                          onClick={handleQuickAddCustomer}
                          className="px-4 py-2 bg-primary-50 dark:bg-primary-900/20 hover:bg-primary-100 dark:hover:bg-primary-900/40 cursor-pointer text-primary-600 dark:text-primary-400 font-bold text-sm flex items-center gap-2"
                        >
                          <Icon name="plus" size={14} />
                          <span>Add "{customerSearch}" as New</span>
                        </div>
                      </div>
                    )}
                  </div>
                  {formData.customerName && !customerSearch && (
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded">
                        Current: {formData.customerName}
                      </span>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Bill Date
                    </label>
                    <input
                      type="date"
                      required
                      className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-700 dark:text-white"
                      value={formatDateForInput(formData.date)}
                      onChange={(e) => {
                        setIsDirty(true);
                        setFormData({ ...formData, date: e.target.value });
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Due Date
                    </label>
                    <input
                      type="date"
                      required
                      className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-700 dark:text-white"
                      value={formatDateForInput(formData.dueDate)}
                      onChange={(e) => {
                        setIsDirty(true);
                        setFormData({ ...formData, dueDate: e.target.value });
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="border rounded-lg overflow-hidden border-slate-200 dark:border-slate-700">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-2 w-16">Sr.</th>
                      <th className="px-4 py-2">Item</th>
                      <th className="px-4 py-2 w-32">Quantity</th>
                      <th className="px-4 py-2 w-24">Unit</th>
                      <th className="px-4 py-2 w-32">Price</th>
                      <th className="px-4 py-2 w-32 text-right">Total</th>
                      <th className="px-4 py-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                    {formData.items?.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2 text-slate-500">{idx + 1}</td>
                        <td className="px-4 py-2 font-medium text-slate-800 dark:text-white">
                          {item.name}
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            className="w-full border border-slate-300 dark:border-slate-600 rounded px-3 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-primary-500 text-right font-medium"
                            value={item.quantity || ""}
                            onChange={(e) =>
                              handleItemChange(
                                idx,
                                "quantity",
                                parseFloat(e.target.value) || 0,
                              )
                            }
                          />
                        </td>
                        <td className="px-4 py-2 text-slate-500">
                          {item.unit}
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="w-full border border-slate-300 dark:border-slate-600 rounded px-3 py-1.5 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-primary-500 text-right font-medium"
                            value={item.rate || ""}
                            onChange={(e) =>
                              handleItemChange(
                                idx,
                                "rate",
                                parseFloat(e.target.value) || 0,
                              )
                            }
                          />
                        </td>
                        <td className="px-4 py-2 text-right font-medium">
                          {formatCurrency(item.amount)}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Icon name="trash-2" size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="p-2 bg-slate-50 dark:bg-slate-700/50">
                  <button
                    type="button"
                    onClick={() => setIsSidebarOpen(true)}
                    className="text-sm text-primary-600 font-medium flex items-center gap-1 hover:text-primary-700"
                  >
                    <Icon name="plus" size={16} /> Add Item via Sidebar
                  </button>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-6 justify-between items-start">
                <div className="flex-1 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <span className="text-sm font-medium">Payment Status:</span>
                    <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsDirty(true);
                          setFormData({
                            ...formData,
                            status: "Paid",
                            paidDate:
                              formData.paidDate || new Date().toISOString(),
                          });
                        }}
                        className={`px-4 py-1.5 text-sm rounded-md transition-all ${formData.status === "Paid" ? "bg-white dark:bg-slate-600 shadow text-emerald-600 font-medium" : "text-slate-500"}`}
                      >
                        Paid
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsDirty(true);
                          setFormData({
                            ...formData,
                            status: "Unpaid",
                            paidDate: undefined,
                          });
                        }}
                        className={`px-4 py-1.5 text-sm rounded-md transition-all ${formData.status === "Unpaid" ? "bg-white dark:bg-slate-600 shadow text-red-600 font-medium" : "text-slate-500"}`}
                      >
                        Unpaid
                      </button>
                    </div>
                  </div>
                  {formData.status === "Paid" && (
                    <div className="animate-fade-in bg-emerald-50 dark:bg-emerald-900/10 p-3 rounded-lg border border-emerald-100 dark:border-emerald-800/30">
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
                          Settlement Date & Time
                        </label>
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
                            setIsDirty(true);
                            // Only update if complete date-time is entered to allow smooth typing
                            if (val.length === 16) {
                              setFormData({
                                ...formData,
                                paidDate: new Date(val).toISOString(),
                              });
                            }
                          }
                        }}
                      />
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1">
                        Easily adjust the date and time manually or via
                        calendar.
                      </p>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Notes
                    </label>
                    <textarea
                      className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-700 dark:text-white h-24 resize-none"
                      placeholder="Additional details..."
                      value={formData.notes || ""}
                      onChange={(e) => {
                        setIsDirty(true);
                        setFormData({ ...formData, notes: e.target.value });
                      }}
                    />
                  </div>
                </div>

                <div className="w-full md:w-80 bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600 dark:text-slate-400">
                      Subtotal
                    </span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {formatCurrency(getSubtotal(formData.items))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600 dark:text-slate-400">
                      Discount (-)
                    </span>
                    <div className="relative w-28">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                        ₹
                      </span>
                      <input
                        type="number"
                        className="w-full pl-5 pr-2 py-1 text-right text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary-500"
                        value={formData.discount || ""}
                        onChange={(e) =>
                          handleExtraFieldChange(
                            "discount",
                            parseFloat(e.target.value) || 0,
                          )
                        }
                      />
                    </div>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600 dark:text-slate-400">
                      Transport (+)
                    </span>
                    <div className="relative w-28">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                        ₹
                      </span>
                      <input
                        type="number"
                        className="w-full pl-5 pr-2 py-1 text-right text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary-500"
                        value={formData.transportCharge || ""}
                        onChange={(e) =>
                          handleExtraFieldChange(
                            "transportCharge",
                            parseFloat(e.target.value) || 0,
                          )
                        }
                      />
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-600 flex justify-between items-center">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Total Amount
                    </span>
                    <span className="font-bold text-xl text-primary-600 dark:text-primary-400">
                      {formatCurrency(formData.amount || 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={manualResetLoading}
                  className="px-3 py-2 border border-orange-300 dark:border-orange-600 rounded-lg text-orange-700 dark:text-orange-300 hover:bg-orange-50 dark:hover:bg-orange-700 transition-colors text-sm"
                >
                  Reset
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center gap-2"
                >
                  {isLoading && (
                    <Icon name="loader-2" className="animate-spin" size={16} />
                  )}{" "}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {discardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
            onClick={() => setDiscardModalOpen(false)}
          />
          <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-md p-6 animate-slide-in">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-4 mx-auto">
              <Icon name="alert-triangle" size={24} />
            </div>
            <h3 className="text-xl font-bold text-center text-slate-900 dark:text-white mb-2">
              Discard Changes?
            </h3>
            <p className="text-center text-slate-500 dark:text-slate-400 mb-6">
              You have unsaved changes. Are you sure you want to discard them?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDiscardModalOpen(false)}
                className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Continue Editing
              </button>
              <button
                onClick={confirmDiscard}
                className="flex-1 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-medium transition-colors"
              >
                Discard Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteModalOpen && currentTransaction && (
        <>
          {console.log("Delete modal rendering", {
            deleteModalOpen,
            currentTransaction: !!currentTransaction,
          })}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden">
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
              onClick={() => setDeleteModalOpen(false)}
            />
            <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-md p-6 animate-slide-in">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-4 mx-auto">
                <Icon name="alert-triangle" size={24} />
              </div>
              <h3 className="text-xl font-bold text-center text-slate-900 dark:text-white mb-2">
                Delete Entry?
              </h3>
              <p className="text-center text-slate-500 dark:text-slate-400 mb-6">
                Are you sure you want to delete Bill{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  #{currentTransaction.billNumber}
                </span>
                ?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Sidebar for Items Selection */}
      {isSidebarOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] transition-opacity print:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
          <div className="fixed top-0 right-0 bottom-0 w-full sm:w-[400px] bg-white dark:bg-slate-900 shadow-2xl z-[70] transform transition-transform duration-300 flex flex-col print:hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Select Items
              </h2>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700"
              >
                Close
              </button>
            </div>

            <div className="p-4 border-b border-slate-200 dark:border-slate-700 space-y-3">
              <select
                value={itemCategoryFilter}
                onChange={(e) => setItemCategoryFilter(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
              >
                <option value="All Categories">All Categories</option>
                <option value="Fertilizers">Fertilizers</option>
                <option value="Seeds">Seeds</option>
                <option value="Insecticides">Insecticides</option>
                <option value="Others">Others</option>
              </select>
              <div className="relative">
                <input
                  type="text"
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  placeholder="Search by name or code..."
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
                  autoFocus
                />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <Icon name="search" size={16} />
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => {
                  const isAdded = formData.items?.some(
                    (i) => i.itemId === item.id,
                  );
                  return (
                    <div
                      key={item.id}
                      onClick={() => !isAdded && handleAddItemFromSidebar(item)}
                      className={`p-3 rounded-lg border transition-all ${
                        isAdded
                          ? "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-60 cursor-not-allowed"
                          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-primary-500 hover:shadow-md cursor-pointer"
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                            <HighlightedText
                              text={item.name}
                              highlight={itemSearch}
                            />
                          </h4>
                          <p className="text-xs text-slate-500 font-mono mt-1">
                            Code: {item.code}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                            item.category === "Fertilizers"
                              ? "bg-emerald-100 text-emerald-800"
                              : item.category === "Seeds"
                                ? "bg-blue-100 text-blue-800"
                                : item.category === "Insecticides"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          {item.category}
                        </span>
                      </div>
                      <div className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                        {formatCurrency(item.price)} / {item.unit}
                      </div>
                      {isAdded && (
                        <span className="text-xs text-emerald-600 font-medium flex items-center mt-1">
                          <Icon name="check" size={12} className="mr-1" /> Added
                        </span>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-slate-500">
                  No items found
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
};
