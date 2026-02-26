import React from 'react';
import { UdhaarTransaction, Customer } from '../../types';
import { MOCK_CUSTOMERS } from '../../constants';

interface BillPrintTemplateProps {
  transaction: UdhaarTransaction | null;
  ref?: React.RefObject<HTMLDivElement | null>;
}

// --- Amount in Words Utility (Indian Numbering System) ---
const convertToWords = (amount: number): string => {
  const [rupees, paise] = amount.toFixed(2).split('.');
  
  const numToWords = (num: number): string => {
    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    
    if (num < 20) return a[num];
    const digit = num % 10;
    if (num < 100) return b[Math.floor(num / 10)] + (digit ? '-' + a[digit] : ' ');
    if (num < 1000) return a[Math.floor(num / 100)] + 'Hundred ' + (num % 100 === 0 ? '' : 'and ' + numToWords(num % 100));
    return '';
  };

  const convertWholeNumber = (n: number): string => {
    if (n === 0) return '';
    let str = '';
    
    if (Math.floor(n / 10000000) > 0) {
      str += convertWholeNumber(Math.floor(n / 10000000)) + 'Crore ';
      n %= 10000000;
    }
    if (Math.floor(n / 100000) > 0) {
      str += numToWords(Math.floor(n / 100000)) + 'Lakh ';
      n %= 100000;
    }
    if (Math.floor(n / 1000) > 0) {
      str += numToWords(Math.floor(n / 1000)) + 'Thousand ';
      n %= 1000;
    }
    str += numToWords(n);
    return str;
  };

  const rupeeText = parseInt(rupees) === 0 ? 'Zero ' : convertWholeNumber(parseInt(rupees));
  let result = `Rupees ${rupeeText}`;
  
  if (parseInt(paise) > 0) {
    result += `and ${numToWords(parseInt(paise))}Paise `;
  }
  
  return result + 'Only';
};

export const BillPrintTemplate = React.forwardRef<HTMLDivElement, BillPrintTemplateProps>(({ transaction }, ref) => {
  if (!transaction) return null;

  const fullCustomer = MOCK_CUSTOMERS.find(c => c.id === transaction.customerId) || {
      name: transaction.customerName,
      address: 'Address not available',
      mobile: 'N/A',
      email: ''
  } as Customer;

  const subtotal = transaction.items?.reduce((acc, item) => acc + item.amount, 0) || 0;

  return (
    <div className="hidden print:block print:fixed print:inset-0 print:bg-white print:z-[9999]" ref={ref}>
      <style>
        {`
          @media print {
            @page { size: A4; margin: 10mm; }
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white !important; }
            .print-border { border: 1.5pt solid #000 !important; }
            .print-bg-gray { background-color: #f1f5f9 !important; }
          }
        `}
      </style>
      
      <div className="w-[210mm] min-h-[280mm] mx-auto bg-white p-6 text-slate-900 font-sans print-border flex flex-col relative overflow-hidden">
        {/* Invoice Header Title */}
        <div className="text-center border-b border-slate-900 pb-2 mb-4">
           <h2 className="text-xl font-black uppercase tracking-widest underline">Tax Invoice</h2>
        </div>

        {/* Company Header */}
        <div className="grid grid-cols-2 gap-4 mb-6">
           <div className="space-y-1">
              <h1 className="text-2xl font-black text-slate-900 uppercase">Lumina Analytics</h1>
              <p className="text-xs font-bold text-slate-700">Premier Agricultural Solutions & Credit Management</p>
              <p className="text-xs leading-relaxed mt-2">
                 123, Business Park, Tech City,<br />
                 Maharashtra, India - 400001
              </p>
              <div className="text-[10px] mt-2 space-y-0.5">
                 <p><span className="font-bold">GSTIN:</span> 27ABCDE1234F1Z5</p>
                 <p><span className="font-bold">PAN:</span> ABXPC1234Z</p>
                 <p><span className="font-bold">Contact:</span> +91 98765 43210</p>
              </div>
           </div>
           <div className="border-l border-slate-300 pl-4 space-y-2">
              <div className="grid grid-cols-2 text-xs">
                 <span className="font-bold uppercase">Invoice No:</span>
                 <span className="font-mono font-black">{transaction.billNumber}</span>
              </div>
              <div className="grid grid-cols-2 text-xs">
                 <span className="font-bold uppercase">Dated:</span>
                 <span>{new Date(transaction.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
              </div>
              <div className="grid grid-cols-2 text-xs">
                 <span className="font-bold uppercase">Due Date:</span>
                 <span className="font-bold text-rose-700">{new Date(transaction.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
              </div>
              <div className="grid grid-cols-2 text-xs border-t border-slate-200 pt-2 mt-2">
                 <span className="font-bold uppercase">Place of Supply:</span>
                 <span>Maharashtra (27)</span>
              </div>
           </div>
        </div>

        {/* Billing Info Section */}
        <div className="grid grid-cols-2 border border-slate-900 mb-6">
           <div className="p-3 border-r border-slate-900">
              <p className="text-[10px] font-black uppercase text-slate-500 mb-2">Details of Receiver (Billed to)</p>
              <h3 className="text-sm font-black uppercase">{fullCustomer.name}</h3>
              <p className="text-xs leading-relaxed mt-1">{fullCustomer.address || 'Address details on file'}</p>
              <p className="text-xs mt-2 font-bold">Contact: {fullCustomer.mobile}</p>
           </div>
           <div className="p-3">
              <p className="text-[10px] font-black uppercase text-slate-500 mb-2">Terms of Payment</p>
              <p className="text-xs font-medium">Credit Period: 30 Days</p>
              <p className="text-xs mt-1">Status: <span className="font-bold uppercase">{transaction.status}</span></p>
              {transaction.paidDate && (
                 <p className="text-xs mt-1">Paid On: {new Date(transaction.paidDate).toLocaleDateString()}</p>
              )}
           </div>
        </div>

        {/* Product Table */}
        <div className="flex-1">
           <table className="w-full border-collapse border border-slate-900 text-[11px]">
              <thead className="print-bg-gray">
                 <tr className="border-b border-slate-900">
                    <th className="border-r border-slate-900 p-2 w-[5%] text-center">Sr.</th>
                    <th className="border-r border-slate-900 p-2 w-[45%] text-left">Description of Goods</th>
                    <th className="border-r border-slate-900 p-2 w-[10%] text-center">HSN</th>
                    <th className="border-r border-slate-900 p-2 w-[10%] text-right">Quantity</th>
                    <th className="border-r border-slate-900 p-2 w-[15%] text-right">Rate (₹)</th>
                    <th className="p-2 w-[15%] text-right">Amount (₹)</th>
                 </tr>
              </thead>
              <tbody>
                 {transaction.items?.map((item, index) => (
                    <tr key={item.id} className="border-b border-slate-200">
                       <td className="border-r border-slate-900 p-2 text-center">{index + 1}</td>
                       <td className="border-r border-slate-900 p-2 font-bold uppercase">{item.name}</td>
                       <td className="border-r border-slate-900 p-2 text-center">---</td>
                       <td className="border-r border-slate-900 p-2 text-right">{item.quantity} {item.unit}</td>
                       <td className="border-r border-slate-900 p-2 text-right">{item.rate.toFixed(2)}</td>
                       <td className="p-2 text-right font-bold">{item.amount.toFixed(2)}</td>
                    </tr>
                 ))}
                 {/* Padding rows to maintain size */}
                 {[...Array(Math.max(0, 8 - (transaction.items?.length || 0)))].map((_, i) => (
                    <tr key={`pad-${i}`} className="h-6">
                       <td className="border-r border-slate-900"></td>
                       <td className="border-r border-slate-900"></td>
                       <td className="border-r border-slate-900"></td>
                       <td className="border-r border-slate-900"></td>
                       <td className="border-r border-slate-900"></td>
                       <td></td>
                    </tr>
                 ))}
              </tbody>
              <tfoot className="border-t border-slate-900 font-bold">
                 <tr>
                    <td colSpan={3} className="p-2 text-right border-r border-slate-900 uppercase">Total</td>
                    <td className="border-r border-slate-900 p-2 text-right">
                       {transaction.items?.reduce((sum, i) => sum + i.quantity, 0)}
                    </td>
                    <td className="border-r border-slate-900"></td>
                    <td className="p-2 text-right">₹ {subtotal.toFixed(2)}</td>
                 </tr>
              </tfoot>
           </table>

           <div className="mt-4 grid grid-cols-2 gap-8">
              <div className="space-y-4">
                 <div className="border border-slate-400 p-2 rounded">
                    <p className="text-[9px] font-black uppercase text-slate-500 mb-1">Amount Chargeable (in words)</p>
                    <p className="text-xs font-bold italic">{convertToWords(transaction.amount)}</p>
                 </div>
                 <div className="text-[10px] space-y-1">
                    <p className="font-bold underline uppercase">Bank Details:</p>
                    <p>Bank Name: State Bank of India</p>
                    <p>A/c No: 987654321000</p>
                    <p>IFSC: SBIN0001234</p>
                    <p>Branch: Tech Park Extension</p>
                 </div>
              </div>
              <div className="space-y-1">
                 <div className="flex justify-between text-xs">
                    <span>Subtotal:</span>
                    <span className="font-bold">₹ {subtotal.toFixed(2)}</span>
                 </div>
                 {transaction.discount ? (
                    <div className="flex justify-between text-xs text-emerald-800">
                       <span>Discount (-):</span>
                       <span className="font-bold">₹ {transaction.discount.toFixed(2)}</span>
                    </div>
                 ) : null}
                 {transaction.transportCharge ? (
                    <div className="flex justify-between text-xs">
                       <span>Freight/Transport:</span>
                       <span className="font-bold">₹ {transaction.transportCharge.toFixed(2)}</span>
                    </div>
                 ) : null}
                 <div className="flex justify-between text-sm font-black border-t border-slate-900 pt-1 mt-2">
                    <span className="uppercase">Grand Total:</span>
                    <span className="text-base">₹ {transaction.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                 </div>
              </div>
           </div>
        </div>

        {/* Footer / Declarations */}
        <div className="mt-12 grid grid-cols-2 border-t border-slate-900 pt-6">
           <div className="text-[9px] pr-8 text-justify">
              <p className="font-bold text-xs uppercase mb-2">Declaration:</p>
              <p>We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct. Goods once sold will not be taken back. Interest @ 24% p.a. will be charged if payment is not received within 30 days. All disputes are subject to Mumbai Jurisdiction.</p>
           </div>
           <div className="text-center flex flex-col justify-between items-center">
              <p className="text-xs font-bold uppercase">for Lumina Analytics</p>
              <div className="h-16 w-32 border-b border-slate-400 border-dashed mt-4"></div>
              <p className="text-[10px] font-bold mt-2 uppercase">Authorized Signatory</p>
           </div>
        </div>

        {/* Computer Generated Disclaimer */}
        <div className="absolute bottom-2 left-0 right-0 text-center">
           <p className="text-[8px] text-slate-400 italic">This is a computer generated invoice and does not require a physical signature.</p>
        </div>
      </div>
    </div>
  );
});

BillPrintTemplate.displayName = 'BillPrintTemplate';
