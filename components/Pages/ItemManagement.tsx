import React, { useState, useEffect, useMemo } from "react";
import { Item, ItemCategory, ItemUnit } from "../../types";
import { useData } from "../../context/DataContext";
import { Icon } from "../ui/Icon";
import { useToast } from "../../context/ToastContext";

// Highlight component for search results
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

export const ItemManagement: React.FC = () => {
  const { addToast } = useToast();
  const {
    items,
    addItem,
    updateItem,
    deleteItem,
    deleteCategory,
    customCategories,
    addCustomCategory,
    removeCustomCategory,
  } = useData();

  // State
  const [filterCategory, setFilterCategory] = useState<
    "All Items" | ItemCategory
  >("All Items");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(
    new Set(),
  );
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Sorting State
  const [sortConfig, setSortConfig] = useState<{
    key: keyof Item;
    direction: "asc" | "desc";
  } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"view" | "edit" | "add">("view");
  const [currentItem, setCurrentItem] = useState<Item | null>(null);
  const [formData, setFormData] = useState<Partial<Item>>({});
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // Scroll Lock
  useEffect(() => {
    if (isModalOpen || isDeleteOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isModalOpen, isDeleteOpen]);

  // Derived Data
  const filteredItems = useMemo(() => {
    let result = items;

    // Filter by Category
    if (filterCategory !== "All Items") {
      result = result.filter((item) => item.category === filterCategory);
    }

    // Filter by Search
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(
        (item) =>
          item.name.toLowerCase().includes(lowerQuery) ||
          item.code.toLowerCase().includes(lowerQuery) ||
          item.hsnCode.toLowerCase().includes(lowerQuery),
      );
    }

    // Sort
    if (sortConfig) {
      result = [...result].sort((a, b) => {
        if (a[sortConfig.key]! < b[sortConfig.key]!) {
          return sortConfig.direction === "asc" ? -1 : 1;
        }
        if (a[sortConfig.key]! > b[sortConfig.key]!) {
          return sortConfig.direction === "asc" ? 1 : -1;
        }
        return 0;
      });
    }

    return result;
  }, [items, filterCategory, searchQuery, sortConfig]);

  const totalPages = Math.ceil(filteredItems.length / pageSize);
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  // Handlers
  const handleSort = (key: keyof Item) => {
    let direction: "asc" | "desc" = "asc";
    if (
      sortConfig &&
      sortConfig.key === key &&
      sortConfig.direction === "asc"
    ) {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const toggleSelectAll = () => {
    if (selectedItemIds.size === paginatedItems.length) {
      setSelectedItemIds(new Set());
    } else {
      setSelectedItemIds(new Set(paginatedItems.map((i) => i.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedItemIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedItemIds(newSet);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(value);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getCategoryBadgeColor = (category: string) => {
    switch (category) {
      case "Fertilizers":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400";
      case "Seeds":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
      case "Insecticides":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      case "Others":
        return "bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-400";
      default:
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400";
    }
  };

  const getAllCategories = () => {
    const standardCategories = [
      "Fertilizers",
      "Seeds",
      "Insecticides",
      "Others",
    ];
    // Categories from actual items
    const itemCategories = Array.from(
      new Set(items.map((item) => item.category)),
    );
    // Merge: standard first, then any custom (from database), then any from items not yet in either
    const all = [
      ...new Set([
        ...standardCategories,
        ...customCategories,
        ...itemCategories,
      ]),
    ];
    return all;
  };

  const handleCreateNewCategory = async () => {
    if (!newCategoryName.trim()) {
      addToast("Please enter a category name", "error");
      return;
    }

    const trimmedCategory = newCategoryName.trim();
    const existingCategories = getAllCategories();

    if (
      existingCategories
        .map((c) => c.toLowerCase())
        .includes(trimmedCategory.toLowerCase())
    ) {
      addToast("Category already exists", "error");
      return;
    }

    // Persist to database via DataContext
    await addCustomCategory(trimmedCategory);

    // Pre-select the new category in the form (if modal is open)
    setFormData((prev) => ({
      ...prev,
      category: trimmedCategory as ItemCategory,
    }));
    setFilterCategory(trimmedCategory as any);
    setShowNewCategoryInput(false);
    setNewCategoryName("");
    addToast(`Category "${trimmedCategory}" created successfully`, "success");
  };

  const handleDeleteCategory = async (category: string) => {
    const itemsInCategory = items.filter((item) => item.category === category);

    if (itemsInCategory.length === 0) {
      // No items in this category — remove from custom list and update filter
      await removeCustomCategory(category);
      addToast(`Category "${category}" deleted successfully`, "success");
      if (filterCategory === category) {
        setFilterCategory("All Items");
      }
      return;
    }

    // Has items — show confirmation before migrating them to "Others"
    setCategoryToDelete(category);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteCategory = async () => {
    if (!categoryToDelete) return;

    try {
      await deleteCategory(categoryToDelete, "Others");
      addToast(
        `Category "${categoryToDelete}" deleted successfully. Items moved to "Others"`,
        "success",
      );
      if (filterCategory === categoryToDelete) {
        setFilterCategory("All Items");
      }
    } catch (error) {
      addToast("Failed to delete category", "error");
    } finally {
      setShowDeleteConfirm(false);
      setCategoryToDelete(null);
    }
  };

  const handleExport = () => {
    setIsLoading(true);
    setTimeout(() => {
      const headers = ["Name,Code,HSN Code,Price,Unit,Category,Description\n"];
      const rows = filteredItems
        .map(
          (i) =>
            `"${i.name}",${i.code},${i.hsnCode},${i.price},${i.unit},${i.category},"${i.description || ""}"`,
        )
        .join("\n");

      const blob = new Blob([headers + rows], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "items_inventory.csv";
      a.click();
      window.URL.revokeObjectURL(url);

      setIsLoading(false);
      addToast("Items exported successfully", "success");
    }, 1000);
  };

  // CSV import helpers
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

  const handleImportItems = async (file: File) => {
    if (!file || !file.name.toLowerCase().endsWith(".csv")) {
      addToast("Please select a valid CSV file.", "error");
      return;
    }

    setIsImporting(true);
    let imported = 0;
    let failed = 0;

    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        addToast("CSV has no data rows.", "warning");
        return;
      }

      const headersRaw = parseCSVLine(lines[0]);
      const normalize = (s: string) => s.toLowerCase().replace(/\s/g, "");
      const headerIndex = (names: string[]) => {
        for (const n of names) {
          const idx = headersRaw.findIndex(
            (h) => normalize(h) === normalize(n),
          );
          if (idx >= 0) return idx;
        }
        return -1;
      };

      const idxName = headerIndex(["Name", "ItemName"]);
      const idxCode = headerIndex(["Code", "ItemCode"]);
      const idxHsn = headerIndex(["HSNCode", "HSN Code"]);
      const idxPrice = headerIndex(["Price"]);
      const idxUnit = headerIndex(["Unit"]);
      const idxCategory = headerIndex(["Category"]);
      const idxDesc = headerIndex(["Description"]);

      if (idxName === -1 || idxCode === -1 || idxHsn === -1 || idxPrice === -1) {
        addToast(
          "CSV must have at least Name, Code, HSN Code, and Price columns.",
          "error",
        );
        return;
      }

      for (let r = 1; r < lines.length; r++) {
        const row = parseCSVLine(lines[r]);
        if (row.length === 0) continue;

        const get = (idx: number) =>
          idx >= 0 && row[idx] !== undefined ? row[idx].trim() : "";

        const name = get(idxName);
        const code = get(idxCode);
        const hsnCode = get(idxHsn);
        const priceStr = get(idxPrice);
        const unitStr = idxUnit >= 0 ? get(idxUnit) : "";
        const categoryStr = idxCategory >= 0 ? get(idxCategory) : "";
        const desc = idxDesc >= 0 ? get(idxDesc) : "";

        if (!name || !code || !hsnCode) {
          failed++;
          continue;
        }

        const price = parseFloat(priceStr);
        if (Number.isNaN(price) || price < 0) {
          failed++;
          continue;
        }

        const validUnits: ItemUnit[] = [
          "kg",
          "L",
          "m",
          "Pack",
          "Bottle",
          "Box",
          "Piece",
        ];
        const unit = (validUnits.includes(unitStr as ItemUnit)
          ? (unitStr as ItemUnit)
          : "Piece") as ItemUnit;

        const category =
          (categoryStr as ItemCategory) && categoryStr.trim().length > 0
            ? (categoryStr as ItemCategory)
            : ("Others" as ItemCategory);

        try {
          await addItem({
            id: "",
            name,
            code,
            hsnCode,
            price,
            unit,
            category,
            description: desc,
            createdAt: new Date().toISOString(),
          } as Item);
          imported++;
        } catch {
          failed++;
        }
      }

      if (imported > 0) {
        addToast(
          `Imported ${imported} items from CSV${
            failed ? ` (${failed} rows skipped)` : ""
          }.`,
          "success",
        );
      } else {
        addToast("No items were imported from CSV.", "warning");
      }
    } catch {
      addToast("Failed to read or process the CSV file.", "error");
    } finally {
      setIsImporting(false);
    }
  };

  const handleImportFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleImportItems(file);
    }
    e.target.value = "";
  };

  // Modal Handlers
  const openViewModal = (item: Item) => {
    setCurrentItem(item);
    setModalMode("view");
    setIsModalOpen(true);
  };

  const openEditModal = (item: Item) => {
    setCurrentItem(item);
    setFormData({ ...item });
    setValidationErrors({});
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const openAddModal = () => {
    setCurrentItem(null);
    setFormData({ unit: "Piece", category: "Others" }); // Defaults
    setValidationErrors({});
    setModalMode("add");
    setIsModalOpen(true);
  };

  const confirmDelete = (item: Item) => {
    setItemToDelete(item);
    setIsDeleteOpen(true);
  };

  const confirmBulkDelete = () => {
    setItemToDelete(null);
    setIsDeleteOpen(true);
  };

  const handleDelete = () => {
    setIsLoading(true);
    setTimeout(() => {
      if (itemToDelete) {
        // Single Item Delete
        deleteItem(itemToDelete.id);
        if (selectedItemIds.has(itemToDelete.id)) {
          const newSet = new Set(selectedItemIds);
          newSet.delete(itemToDelete.id);
          setSelectedItemIds(newSet);
        }
        setItemToDelete(null);
        addToast("Item deleted successfully", "success");
      } else {
        // Bulk Delete
        selectedItemIds.forEach((id) => deleteItem(id));
        addToast(
          `${selectedItemIds.size} items deleted successfully`,
          "success",
        );
        setSelectedItemIds(new Set());
      }
      setIsDeleteOpen(false);
      setIsModalOpen(false);
      setIsLoading(false);
    }, 500);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name?.trim()) errors.name = "Item Name is required";
    if (!formData.code?.trim()) errors.code = "Item Code is required";
    if (!formData.hsnCode?.trim()) errors.hsnCode = "HSN Code is required";
    if (formData.price === undefined || formData.price < 0)
      errors.price = "Valid price is required";

    // Unique Code Check (exclude current item if editing)
    const duplicateCode = items.find(
      (i) =>
        i.code.toLowerCase() === formData.code?.toLowerCase() &&
        (modalMode === "add" || i.id !== currentItem?.id),
    );
    if (duplicateCode) errors.code = "Item Code must be unique";

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      if (modalMode === "edit" && currentItem) {
        await updateItem({ ...currentItem, ...formData } as Item);
        addToast("Item updated successfully", "success");
      } else if (modalMode === "add") {
        const newItem: Item = {
          id: Math.random().toString(36).substr(2, 9),
          createdAt: new Date().toISOString(),
          ...formData,
        } as Item;
        await addItem(newItem);
        addToast("Item created successfully", "success");
      }
      setIsModalOpen(false);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="animate-fade-in p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Item Management
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Total Items:{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {items.length}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {selectedItemIds.size > 0 && (
            <button
              onClick={confirmBulkDelete}
              className="flex items-center space-x-2 px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
            >
              <Icon name="trash-2" size={16} />
              <span>Delete ({selectedItemIds.size})</span>
            </button>
          )}
          <button
            onClick={handleExport}
            disabled={isLoading}
            className="flex items-center space-x-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            {isLoading ? (
              <Icon name="loader-2" className="animate-spin" size={16} />
            ) : (
              <Icon name="download" size={16} />
            )}
            <span>Export CSV</span>
          </button>
          <label className="flex items-center space-x-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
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
          <button
            onClick={openAddModal}
            className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
          >
            <Icon name="plus" size={16} />
            <span>Add Item</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {selectedItemIds.size > 0 && (
          <button
            onClick={confirmBulkDelete}
            className="flex items-center space-x-2 px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
          >
            <Icon name="trash-2" size={16} />
            <span>Delete ({selectedItemIds.size})</span>
          </button>
        )}
        <button
          onClick={handleExport}
          disabled={isLoading}
          className="flex items-center space-x-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        >
          {isLoading ? (
            <Icon name="loader-2" className="animate-spin" size={16} />
          ) : (
            <Icon name="download" size={16} />
          )}
          <span>Export CSV</span>
        </button>
        <button
          onClick={openAddModal}
          className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
        >
          <Icon name="plus" size={16} />
          <span>Add Item</span>
        </button>
      </div>

      {/* Controls Section */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Category Filter */}
        <div className="flex items-center space-x-4 w-full md:w-auto overflow-x-auto no-scrollbar">
          {getAllCategories().map((cat) => {
            const isStandardCategory = [
              "Fertilizers",
              "Seeds",
              "Insecticides",
              "Others",
            ].includes(cat as string);
            const itemsInCategory = items.filter(
              (item) => item.category === cat,
            );

            return (
              <div key={cat as string} className="relative group">
                <button
                  onClick={() => {
                    setFilterCategory(cat as any);
                    setCurrentPage(1);
                  }}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    filterCategory === cat
                      ? "bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
                  }`}
                >
                  {cat}
                </button>

                {/* Delete button for non-standard categories */}
                {!isStandardCategory && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCategory(cat as string);
                    }}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-red-600"
                    title={`Delete category "${cat}"`}
                  >
                    <Icon name="x" size={10} />
                  </button>
                )}
              </div>
            );
          })}
          <button
            onClick={() => setShowNewCategoryInput(!showNewCategoryInput)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
              showNewCategoryInput
                ? "bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
            }`}
          >
            <Icon name="plus" size={14} className="mr-1" />
            New Category
          </button>
        </div>

        {/* New Category Input */}
        {showNewCategoryInput && (
          <div className="mt-3 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-700">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter new category name..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleCreateNewCategory();
                  }
                }}
                className="flex-1 px-3 py-2 border border-purple-300 dark:border-purple-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-slate-700 dark:text-white"
                autoFocus
              />
              <button
                onClick={handleCreateNewCategory}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors"
              >
                Create
              </button>
              <button
                onClick={() => {
                  setShowNewCategoryInput(false);
                  setNewCategoryName("");
                }}
                className="px-3 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors"
              >
                <Icon name="x" size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Global Search */}
        <div className="relative w-full md:w-80">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Icon name="search" size={18} />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items by name..."
            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 py-2 pl-10 pr-10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
          />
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

      {/* Items Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col min-h-[600px]">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-6 py-4 w-10 bg-slate-50 dark:bg-slate-900">
                  <input
                    type="checkbox"
                    checked={
                      selectedItemIds.size === paginatedItems.length &&
                      paginatedItems.length > 0
                    }
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 w-4 h-4 cursor-pointer"
                  />
                </th>
                <th
                  className="px-6 py-4 cursor-pointer hover:text-primary-600 bg-slate-50 dark:bg-slate-900"
                  onClick={() => handleSort("name")}
                >
                  Item Name
                </th>
                <th
                  className="px-6 py-4 cursor-pointer hover:text-primary-600 bg-slate-50 dark:bg-slate-900"
                  onClick={() => handleSort("code")}
                >
                  Code
                </th>
                <th
                  className="px-6 py-4 cursor-pointer hover:text-primary-600 bg-slate-50 dark:bg-slate-900"
                  onClick={() => handleSort("hsnCode")}
                >
                  HSN Code
                </th>
                <th
                  className="px-6 py-4 text-right cursor-pointer hover:text-primary-600 bg-slate-50 dark:bg-slate-900"
                  onClick={() => handleSort("price")}
                >
                  Price
                </th>
                <th className="px-6 py-4 bg-slate-50 dark:bg-slate-900">
                  Unit
                </th>
                <th className="px-6 py-4 bg-slate-50 dark:bg-slate-900">
                  Category
                </th>
                <th className="px-6 py-4 text-center bg-slate-50 dark:bg-slate-900">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {paginatedItems.length > 0 ? (
                paginatedItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedItemIds.has(item.id)}
                        onChange={() => toggleSelect(item.id)}
                        className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 w-4 h-4 cursor-pointer"
                      />
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">
                      <HighlightedText
                        text={item.name}
                        highlight={searchQuery}
                      />
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                      <HighlightedText
                        text={item.code}
                        highlight={searchQuery}
                      />
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                      <HighlightedText
                        text={item.hsnCode}
                        highlight={searchQuery}
                      />
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-slate-900 dark:text-white">
                      {formatCurrency(item.price)}
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                      {item.unit}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryBadgeColor(item.category)}`}
                      >
                        {item.category}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => openViewModal(item)}
                          className="p-2 text-primary-600 hover:bg-primary-50 rounded-full transition-colors"
                          title="View Details"
                        >
                          <Icon name="eye" size={18} />
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          className="p-2 text-amber-500 hover:bg-amber-50 rounded-full transition-colors"
                          title="Edit Item"
                        >
                          <Icon name="pencil" size={18} />
                        </button>
                        <button
                          onClick={() => confirmDelete(item)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                          title="Delete Item"
                        >
                          <Icon name="trash-2" size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
                      <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-full mb-3">
                        <Icon name="package-x" size={32} />
                      </div>
                      <p className="text-lg font-medium">
                        No items found matching your search
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-sm text-slate-500 dark:text-slate-400">
            Showing{" "}
            <span className="font-medium text-slate-900 dark:text-white">
              {Math.min(filteredItems.length, (currentPage - 1) * pageSize + 1)}
            </span>{" "}
            to{" "}
            <span className="font-medium text-slate-900 dark:text-white">
              {Math.min(filteredItems.length, currentPage * pageSize)}
            </span>{" "}
            of{" "}
            <span className="font-medium text-slate-900 dark:text-white">
              {filteredItems.length}
            </span>{" "}
            items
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
              <option value={15}>15 per page</option>
              <option value={30}>30 per page</option>
              <option value={50}>50 per page</option>
              <option value={100}>100 per page</option>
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

      {/* Main Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity"
            onClick={() => setIsModalOpen(false)}
          />
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] animate-slide-in">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {modalMode === "view"
                  ? "Item Details"
                  : modalMode === "edit"
                    ? "Edit Item"
                    : "Add New Item"}
              </h2>
              {/* Removed X Button */}
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto">
              {modalMode === "view" && currentItem ? (
                <div className="space-y-6">
                  {/* Header Info */}
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                        {currentItem.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${getCategoryBadgeColor(currentItem.category)}`}
                        >
                          {currentItem.category}
                        </span>
                        <span className="text-slate-400 text-sm">•</span>
                        <span className="text-slate-500 dark:text-slate-400 text-sm">
                          Created: {formatDate(currentItem.createdAt)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-slate-900 dark:text-white">
                        {formatCurrency(currentItem.price)}
                      </div>
                      <div className="text-sm text-slate-500 dark:text-slate-400">
                        per {currentItem.unit}
                      </div>
                    </div>
                  </div>

                  <hr className="border-slate-100 dark:border-slate-700" />

                  {/* Details Grid */}
                  <div className="grid grid-cols-2 gap-6">
                    <div className="bg-slate-50 dark:bg-slate-700/30 p-4 rounded-lg">
                      <span className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                        Item Code
                      </span>
                      <div className="font-mono text-lg text-slate-800 dark:text-slate-200 mt-1">
                        {currentItem.code}
                      </div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-700/30 p-4 rounded-lg">
                      <span className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                        HSN Code
                      </span>
                      <div className="font-mono text-lg text-slate-800 dark:text-slate-200 mt-1">
                        {currentItem.hsnCode}
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                      Description
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-lg border border-slate-100 dark:border-slate-700 min-h-[100px]">
                      {currentItem.description ||
                        "No description provided for this item."}
                    </p>
                  </div>

                  {/* Related Actions */}
                  <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-700 gap-3">
                    <button
                      onClick={() => confirmDelete(currentItem)}
                      className="text-red-600 hover:text-red-700 text-sm font-medium flex items-center gap-1"
                    >
                      <Icon name="trash-2" size={16} /> Delete Item
                    </button>
                    <button
                      onClick={() => openEditModal(currentItem)}
                      className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1"
                    >
                      <Icon name="pencil" size={16} /> Edit Item
                    </button>
                  </div>
                </div>
              ) : (
                <form id="itemForm" onSubmit={handleSave} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2 space-y-1">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Item Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 bg-white dark:bg-slate-700 dark:text-white ${validationErrors.name ? "border-red-500 focus:ring-red-200" : "border-slate-300 dark:border-slate-600 focus:ring-primary-500"}`}
                        value={formData.name || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                      />
                      {validationErrors.name && (
                        <p className="text-xs text-red-500">
                          {validationErrors.name}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Item Code <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 bg-white dark:bg-slate-700 dark:text-white ${validationErrors.code ? "border-red-500 focus:ring-red-200" : "border-slate-300 dark:border-slate-600 focus:ring-primary-500"}`}
                        value={formData.code || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, code: e.target.value })
                        }
                      />
                      {validationErrors.code && (
                        <p className="text-xs text-red-500">
                          {validationErrors.code}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        HSN Code <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 bg-white dark:bg-slate-700 dark:text-white ${validationErrors.hsnCode ? "border-red-500 focus:ring-red-200" : "border-slate-300 dark:border-slate-600 focus:ring-primary-500"}`}
                        value={formData.hsnCode || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, hsnCode: e.target.value })
                        }
                      />
                      {validationErrors.hsnCode && (
                        <p className="text-xs text-red-500">
                          {validationErrors.hsnCode}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Price (₹) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 bg-white dark:bg-slate-700 dark:text-white ${validationErrors.price ? "border-red-500 focus:ring-red-200" : "border-slate-300 dark:border-slate-600 focus:ring-primary-500"}`}
                        value={formData.price ?? ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            price: parseFloat(e.target.value),
                          })
                        }
                      />
                      {validationErrors.price && (
                        <p className="text-xs text-red-500">
                          {validationErrors.price}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Unit
                      </label>
                      <select
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-slate-700 dark:text-white"
                        value={formData.unit || "Piece"}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            unit: e.target.value as ItemUnit,
                          })
                        }
                      >
                        <option value="Piece">Piece</option>
                        <option value="kg">Kilogram (kg)</option>
                        <option value="L">Liter (L)</option>
                        <option value="m">Meter (m)</option>
                        <option value="Pack">Pack</option>
                        <option value="Bottle">Bottle</option>
                        <option value="Box">Box</option>
                      </select>
                    </div>

                    <div className="md:col-span-2 space-y-1">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Category
                      </label>
                      <select
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-slate-700 dark:text-white"
                        value={formData.category || "Others"}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            category: e.target.value as ItemCategory,
                          })
                        }
                      >
                        {getAllCategories().map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2 space-y-1">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Description
                      </label>
                      <textarea
                        rows={4}
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-slate-700 dark:text-white resize-none"
                        value={formData.description || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                        placeholder="Enter item details..."
                      />
                    </div>
                  </div>
                </form>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-800">
              {modalMode === "view" ? (
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                >
                  Close
                </button>
              ) : (
                <>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    form="itemForm"
                    type="submit"
                    disabled={isLoading}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors flex items-center"
                  >
                    {isLoading && (
                      <Icon
                        name="loader-2"
                        className="animate-spin mr-2"
                        size={16}
                      />
                    )}
                    {modalMode === "add" ? "Create Item" : "Save Changes"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {isDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity"
            onClick={() => !isLoading && setIsDeleteOpen(false)}
          />
          <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-md p-6 animate-slide-in">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-4 mx-auto">
              <Icon name="alert-triangle" size={24} />
            </div>
            <h3 className="text-xl font-bold text-center text-slate-900 dark:text-white mb-2">
              {itemToDelete ? "Delete Item?" : "Delete Items?"}
            </h3>
            <p className="text-center text-slate-500 dark:text-slate-400 mb-6">
              Are you sure you want to delete{" "}
              {itemToDelete ? (
                <span className="font-semibold text-slate-900 dark:text-white">
                  {itemToDelete.name}
                </span>
              ) : (
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedItemIds.size} selected items
                </span>
              )}
              ? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setIsDeleteOpen(false)}
                disabled={isLoading}
                className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isLoading}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors flex justify-center items-center"
              >
                {isLoading ? (
                  <Icon name="loader-2" className="animate-spin" size={20} />
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Delete Category
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Are you sure you want to delete the category "{categoryToDelete}"?
              All items in this category will be moved to "Others".
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setCategoryToDelete(null);
                }}
                className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteCategory}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
