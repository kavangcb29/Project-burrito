import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Calendar, Search, FileText } from 'lucide-react';
import ReceiptModal from '../components/ReceiptModal';

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [dateFilter, setDateFilter] = useState('Today'); // Today, Week, Month, All
  const [searchQuery, setSearchQuery] = useState('');
  
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, [dateFilter]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('orders')
        .select(`
          id,
          bill_number,
          created_at,
          total_amount,
          status,
          payment_method,
          customers ( name ),
          order_items (
            quantity,
            subtotal,
            unit_price,
            menu_items ( name )
          )
        `)
        .order('created_at', { ascending: false });

      if (dateFilter !== 'All') {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        let startDate = new Date(today);
        if (dateFilter === 'Week') {
          startDate.setDate(today.getDate() - today.getDay());
        } else if (dateFilter === 'Month') {
          startDate.setDate(1);
        }
        
        query = query.gte('created_at', startDate.toISOString());
      }

      const { data, error } = await query;
      if (error) throw error;
      setOrders(data || []);
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewReceipt = (order) => {
    const subtotal = order.order_items.reduce((sum, item) => sum + item.subtotal, 0);
    const formatted = {
      billNo: order.bill_number,
      customerName: order.customers?.name || 'Walk-in',
      subtotal: subtotal,
      total: order.total_amount,
      tax: order.total_amount - subtotal,
      items: order.order_items.map((item, idx) => ({
        id: idx,
        name: item.menu_items?.name || 'Unknown Item',
        qty: item.quantity,
        price: item.unit_price
      }))
    };
    setSelectedOrder(formatted);
  };

  const filteredOrders = orders.filter(order => 
    order.bill_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.customers?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-8 bg-slate-50 min-h-full flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800">Order History</h1>
          <p className="text-slate-500 font-medium mt-1">View and reprint past transactions.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search Bill No or Customer..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-sm transition-all"
            />
          </div>
          <div className="relative w-full sm:w-auto">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <select
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
              className="w-full sm:w-auto pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-sm font-bold text-slate-700 cursor-pointer appearance-none transition-all shadow-sm"
            >
              <option value="Today">Today</option>
              <option value="Week">This Week</option>
              <option value="Month">This Month</option>
              <option value="All">All Time</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex-1 flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center p-12 text-brand-500 font-bold text-xl animate-pulse">
            Loading orders...
          </div>
        ) : (
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider">Bill No</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider">Date & Time</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider">Customer</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-center">Items</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-right">Total</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-center">Status</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-center">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr><td colSpan="7" className="p-12 text-center text-slate-400 font-medium">No orders found matching criteria.</td></tr>
                ) : (
                  filteredOrders.map(order => (
                    <tr key={order.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-bold text-slate-800 text-sm">{order.bill_number}</td>
                      <td className="p-4 font-semibold text-slate-600 text-sm">
                        {new Date(order.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                      </td>
                      <td className="p-4 font-bold text-slate-700 text-sm">{order.customers?.name || 'Walk-in'}</td>
                      <td className="p-4 text-center text-sm font-medium text-slate-600">
                        <div className="max-w-[150px] mx-auto truncate" title={order.order_items.map(i => `${i.quantity}x ${i.menu_items?.name}`).join(', ')}>
                          {order.order_items.reduce((sum, item) => sum + item.quantity, 0)} items
                        </div>
                      </td>
                      <td className="p-4 text-right font-black text-slate-800">₹{order.total_amount.toFixed(2)}</td>
                      <td className="p-4 text-center">
                        <span className={`px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm ${
                          order.status === 'COMPLETED' ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-orange-100 text-orange-700 border border-orange-200'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button 
                          onClick={() => handleViewReceipt(order)}
                          className="p-2 text-slate-400 hover:text-brand-500 hover:bg-brand-50 rounded-lg transition-colors inline-block cursor-pointer"
                          title="View Receipt"
                        >
                          <FileText className="w-5 h-5 mx-auto" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ReceiptModal 
        isOpen={!!selectedOrder} 
        onClose={() => setSelectedOrder(null)} 
        orderDetails={selectedOrder} 
      />
    </div>
  );
}
