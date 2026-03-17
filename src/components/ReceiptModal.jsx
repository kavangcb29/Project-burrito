import React, { useRef } from 'react';
import Modal from './Modal';
import { Printer } from 'lucide-react';

export default function ReceiptModal({ isOpen, onClose, orderDetails }) {
  const receiptRef = useRef();

  if (!orderDetails) return null;

  const handlePrintBetter = () => {
    const printWindow = window.open('', '', 'height=600,width=400');
    printWindow.document.write('<html><head><title>Print Receipt</title>');
    printWindow.document.write('<style>body{font-family:monospace;padding:20px;margin:0;} .text-center{text-align:center;} .flex{display:flex;} .justify-between{justify-content:space-between;} .font-bold{font-weight:bold;} .my-4{margin:16px 0;} .border-b{border-bottom:1px dashed #000;padding-bottom:8px;margin-bottom:8px;} .text-sm{font-size:12px;} .mb-1{margin-bottom:4px;}</style>');
    printWindow.document.write('</head><body>');
    printWindow.document.write(receiptRef.current.innerHTML);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Order Receipt">
      <div ref={receiptRef} className="bg-white text-slate-800 p-2 font-mono text-sm max-w-[350px] mx-auto border border-slate-200 shadow-sm">
        <div className="text-center mb-4 border-b pb-4">
          <h2 className="font-bold text-lg mb-1">BURRITO & NACHOS</h2>
          <p className="text-xs text-slate-500">123 Spicy Lane, Food Court</p>
          <p className="text-xs text-slate-500">Tel: (555) 123-4567</p>
        </div>
        
        <div className="mb-4">
          <div className="flex justify-between mb-1">
            <span>Bill No:</span>
            <span>{orderDetails.billNo}</span>
          </div>
          <div className="flex justify-between mb-1">
            <span>Date:</span>
            <span>{new Date().toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span>Customer:</span>
            <span>{orderDetails.customerName || 'Walk-in'}</span>
          </div>
        </div>

        <div className="border-b mb-2">
          <div className="flex justify-between font-bold mb-2">
            <span className="w-1/2">Item</span>
            <span className="w-1/4 text-center">Qty</span>
            <span className="w-1/4 text-right">Amount</span>
          </div>
          {orderDetails.items.map(item => (
            <div key={item.id} className="flex justify-between mb-1">
              <span className="w-1/2 break-words text-xs py-0.5">{item.name}</span>
              <span className="w-1/4 text-center">{item.qty}</span>
              <span className="w-1/4 text-right">₹{(item.price * item.qty).toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="mb-4 border-b flex flex-col gap-1 pb-3">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₹{orderDetails.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax (5%)</span>
            <span>₹{orderDetails.tax.toFixed(2)}</span>
          </div>
        </div>

        <div className="flex justify-between font-bold text-base mb-6">
          <span>TOTAL</span>
          <span>₹{orderDetails.total.toFixed(2)}</span>
        </div>

        <div className="text-center text-xs text-slate-500">
          <p>Thank you for your visit!</p>
          <p>Please come again.</p>
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        <button 
          onClick={onClose}
          className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold py-3 px-4 rounded-xl transition-colors shadow-sm"
        >
          Close
        </button>
        <button 
          onClick={handlePrintBetter}
          className="flex-1 bg-brand-500 hover:bg-brand-600 text-white font-semibold flex items-center justify-center gap-2 py-3 px-4 rounded-xl transition-colors shadow-lg shadow-brand-500/30 active:scale-[0.98]"
        >
          <Printer className="w-5 h-5" />
          Print
        </button>
      </div>
    </Modal>
  );
}
