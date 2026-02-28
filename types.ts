export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: "admin" | "user" | "editor";
  // Auth fields
  businessName?: string;
  organizationId: string; // Linked ID for shared data access
  mobile?: string;
  password?: string; // Note: In a real app, never store plain text passwords on frontend types
  joinDate?: string;

  createdByUserId?: string | null;
  createdByUserName?: string | null;  // Parent user who created this member (from CreatedMember table)
  createdSource?: string | null;
  credentialsProvided?: boolean;
}

export interface Metric {
  id: string;
  label: string;
  value: string | number;
  trend: number; // percentage
  trendDirection: "up" | "down" | "neutral";
  icon: string;
}

export interface Transaction {
  id: string;
  customer: string;
  date: string;
  amount: number;
  status: "completed" | "pending" | "failed";
  product: string;
}

export interface WidgetConfig {
  id: string;
  type: "kpi" | "chart" | "table" | "activity" | "ai-assistant";
  title: string;
  visible: boolean;
  size: "small" | "medium" | "large" | "full";
}

export interface ChartDataPoint {
  name: string;
  value: number;
  value2?: number;
}

export enum Theme {
  LIGHT = "light",
  DARK = "dark",
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  timestamp: Date;
  type: "info" | "warning" | "success" | "error";
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  mobile: string;
  balance: number;
  status: "active" | "inactive";
  lastActivity: string;
  address?: string;
  notes?: string;
  joinDate: string;
  organization_id?: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "warning" | "info";
}

export interface BillItem {
  id: string; // unique for the row
  itemId: string; // ref to Item
  name: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
}

export interface UdhaarTransaction {
  id: string;
  customerId: string;
  customerName: string; // Denormalized for easier display/search
  billNumber: string;
  date: string; // Generation Date
  paidDate?: string; // Settlement Date
  dueDate: string;
  amount: number;
  status: "Paid" | "Unpaid";
  category: ItemCategory | "Mixed";
  items?: BillItem[];
  notes?: string;
  discount?: number;
  transportCharge?: number;
  roundOff?: number;
}

export interface PaymentTransaction {
  id: string;
  billNumber: string;
  customerId: string;
  customerName: string;
  date: string;
  paidDate?: string; // New field for settlement tracking
  amount: number;
  paymentMode: "Cash" | "UPI" | "Bank Transfer" | "Cheque" | "Card" | "Online";
  referenceNumber: string;
  status: "Paid" | "Pending" | "Overdue";
  notes?: string;
}

export type ItemCategory = string;
export type ItemUnit = "kg" | "L" | "m" | "Pack" | "Bottle" | "Box" | "Piece";

export interface Item {
  id: string;
  name: string;
  code: string;
  hsnCode: string;
  price: number;
  unit: ItemUnit;
  category: ItemCategory;
  description?: string;
  createdAt: string;
  organization_id?: string;
  customerId?: string;
}
