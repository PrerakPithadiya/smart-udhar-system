import { ChartDataPoint, Metric, Transaction, Notification, Customer, UdhaarTransaction, PaymentTransaction, Item } from './types';

export const MOCK_METRICS: Metric[] = [
  {
    id: '1',
    label: 'Total Revenue',
    value: '₹ 4,52,310',
    trend: 20.1,
    trendDirection: 'up',
    icon: 'dollar-sign',
  },
  {
    id: '2',
    label: 'Active Customers',
    value: '1,240',
    trend: 15.2,
    trendDirection: 'up',
    icon: 'users',
  },
  {
    id: '3',
    label: 'Pending Credit',
    value: '₹ 82,400',
    trend: 4.5,
    trendDirection: 'up',
    icon: 'activity',
  },
  {
    id: '4',
    label: 'Monthly Sales',
    value: '573',
    trend: 10.5,
    trendDirection: 'up',
    icon: 'shopping-cart',
  },
];

export const MOCK_CHART_DATA: ChartDataPoint[] = [
  { name: 'Jan', value: 4000, value2: 2400 },
  { name: 'Feb', value: 3000, value2: 1398 },
  { name: 'Mar', value: 2000, value2: 9800 },
  { name: 'Apr', value: 2780, value2: 3908 },
  { name: 'May', value: 1890, value2: 4800 },
  { name: 'Jun', value: 2390, value2: 3800 },
  { name: 'Jul', value: 3490, value2: 4300 },
];

export const MOCK_PIE_DATA = [
  { name: 'Fertilizers', value: 400 },
  { name: 'Seeds', value: 300 },
  { name: 'Insecticides', value: 300 },
  { name: 'Other', value: 200 },
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: 't1', customer: 'Rajesh Kumar', date: '2023-10-25', amount: 12000, status: 'completed', product: 'DAP Fertilizer' },
  { id: 't2', customer: 'Amit Patel', date: '2023-10-24', amount: 750, status: 'pending', product: 'Wheat Seeds' },
  { id: 't3', customer: 'Sneha Gupta', date: '2023-10-24', amount: 3500, status: 'completed', product: 'Insecticide Spray' },
];

export const MOCK_NOTIFICATIONS: Notification[] = [
  { id: 'n1', title: 'Payment Due', message: 'Bill #1024 for Rajesh Kumar is due today.', read: false, timestamp: new Date(), type: 'warning' },
  { id: 'n2', title: 'Low Stock', message: 'DAP Fertilizer stock is below 10 units.', read: false, timestamp: new Date(Date.now() - 3600000), type: 'error' },
];

export const MOCK_CUSTOMERS: Customer[] = [
  { id: '1001', name: 'Rajesh Kumar', email: 'rajesh.k@example.com', mobile: '9876543210', balance: 15400, status: 'active', lastActivity: '2023-10-25', address: '123 MG Road, Bangalore', joinDate: '2023-01-15' },
  { id: '1002', name: 'Priya Sharma', email: 'priya.s@example.com', mobile: '9876512345', balance: -250, status: 'inactive', lastActivity: '2023-09-12', address: '45 Park Street, Kolkata', joinDate: '2023-02-20' },
  { id: '1003', name: 'Amit Patel', email: 'amit.p@example.com', mobile: '9123456789', balance: 50000, status: 'active', lastActivity: '2023-10-24', address: 'Sector 17, Chandigarh', joinDate: '2022-11-05' },
  { id: '1004', name: 'Sneha Gupta', email: 'sneha.g@example.com', mobile: '8877665544', balance: 0, status: 'active', lastActivity: '2023-10-20', address: 'Civil Lines, Delhi', joinDate: '2023-05-10' },
  { id: '1005', name: 'Vikram Singh', email: 'vikram.s@example.com', mobile: '7766554433', balance: 1200, status: 'active', lastActivity: '2023-10-23', address: 'Jubilee Hills, Hyderabad', joinDate: '2023-03-15' },
];

export const MOCK_ITEMS: Item[] = [
  { id: 'i1', name: 'DAP Fertilizer', code: 'FERT001', hsnCode: '3105', price: 1350, unit: 'Pack', category: 'Fertilizers', createdAt: '2023-09-15T10:00:00' },
  { id: 'i2', name: 'DAP Fertilizer (50kg)', code: 'FERT002', hsnCode: '3105', price: 1400, unit: 'Pack', category: 'Fertilizers', createdAt: '2023-09-16T11:30:00' },
  { id: 'i7', name: 'Cabbage Seeds', code: 'SEED001', hsnCode: '1209', price: 250, unit: 'Pack', category: 'Seeds', createdAt: '2023-09-10T13:00:00' },
  { id: 'i14', name: 'Acephate 75% SP', code: 'PEST001', hsnCode: '3808', price: 600, unit: 'Pack', category: 'Insecticides', createdAt: '2023-09-18T16:15:00' },
];

const generateMockUdhaar = (): UdhaarTransaction[] => {
  const transactions: UdhaarTransaction[] = [];
  const categories = ['Fertilizers', 'Seeds', 'Insecticides', 'Others'] as const;
  
  for (let i = 0; i < 30; i++) {
    const customer = MOCK_CUSTOMERS[i % MOCK_CUSTOMERS.length];
    const item = MOCK_ITEMS[i % MOCK_ITEMS.length];
    
    const qty = (i % 5) + 1;
    const subtotal = Math.round(qty * item.price);
    const finalAmount = subtotal;

    const date = new Date();
    date.setDate(date.getDate() - i * 2);
    const dateStr = date.toISOString().split('T')[0];
    
    const dueDate = new Date(date);
    dueDate.setDate(dueDate.getDate() + 30);
    const dueDateStr = dueDate.toISOString().split('T')[0];

    transactions.push({
      id: `u${i + 1}`,
      customerId: customer.id,
      customerName: customer.name,
      billNumber: (1000 + i).toString(), // Purely numeric bill numbers
      date: dateStr,
      dueDate: dueDateStr,
      amount: finalAmount,
      status: i % 4 === 0 ? 'Paid' : 'Unpaid',
      category: categories[i % categories.length] as any,
      items: [
        { 
          id: `bi${i}_1`, 
          itemId: item.id, 
          name: item.name, 
          quantity: qty, 
          unit: item.unit, 
          rate: item.price, 
          amount: subtotal 
        }
      ],
      discount: 0,
      transportCharge: 0,
      roundOff: 0
    });
  }
  return transactions;
};

export const MOCK_UDHAAR: UdhaarTransaction[] = generateMockUdhaar();

const generateMockPayments = (): PaymentTransaction[] => {
  const payments: PaymentTransaction[] = [];
  const modes = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Card', 'Online'] as const;
  
  for (let i = 0; i < 30; i++) {
    const customer = MOCK_CUSTOMERS[i % MOCK_CUSTOMERS.length];
    const date = new Date();
    date.setDate(date.getDate() - (i * 3));
    
    const status = i % 15 === 0 ? 'Pending' : (i % 20 === 0 ? 'Overdue' : 'Paid');
    
    payments.push({
      id: `p${i + 1}`,
      billNumber: (1000 + (i % 30)).toString(), // Purely numeric bill numbers
      customerId: customer.id,
      customerName: customer.name,
      date: date.toISOString().split('T')[0],
      amount: 1000 + (i * 150),
      paymentMode: modes[i % modes.length],
      referenceNumber: i % 2 === 0 ? (900000 + i).toString() : 'N/A',
      status: status as any
    });
  }
  return payments;
};

export const MOCK_PAYMENTS: PaymentTransaction[] = generateMockPayments();