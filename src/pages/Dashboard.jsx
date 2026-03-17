import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { DollarSign, ShoppingBag, TrendingUp, Users, Activity } from 'lucide-react';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    revenue: 0,
    orders: 0,
    aov: 0,
    bestSelling: '-',
    customers: 0
  });
  const [itemBreakdown, setItemBreakdown] = useState([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Get today's start and end date exactly based on local timezone for the query
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayISO = today.toISOString();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowISO = tomorrow.toISOString();

      // Fetch today's orders
      const { data: orders, error: ordersErr } = await supabase
        .from('orders')
        .select('id, total_amount, customer_id')
        .gte('created_at', todayISO)
        .lt('created_at', tomorrowISO)
        .eq('status', 'COMPLETED');

      if (ordersErr) throw ordersErr;

      const orderIds = orders.map(o => o.id);

      // Fetch corresponding order items and menu details
      const { data: orderItems, error: itemsErr } = await supabase
        .from('order_items')
        .select(`
          quantity,
          subtotal,
          menu_items (
            name,
            category
          )
        `)
        .in('order_id', orderIds.length > 0 ? orderIds : [0]); // prevent empty array error

      if (itemsErr) throw itemsErr;

      // Calculate simple stats
      const totalRevenue = orders.reduce((sum, o) => sum + o.total_amount, 0);
      const totalOrders = orders.length;
      const uniqueCustomers = new Set(orders.map(o => o.customer_id).filter(id => id)).size;
      const aov = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      // Process Items and Categories
      const itemMap = {};
      const catMap = {};

      orderItems.forEach(item => {
        // Safe check for soft deleted menu_items that might temporarily return null
        if (!item.menu_items) return; 
        
        const name = item.menu_items.name;
        const cat = item.menu_items.category;
        
        if (!itemMap[name]) itemMap[name] = { name, qty: 0, rev: 0 };
        itemMap[name].qty += item.quantity;
        itemMap[name].rev += item.subtotal;

        if (!catMap[cat]) catMap[cat] = { category: cat, qty: 0, rev: 0 };
        catMap[cat].qty += item.quantity;
        catMap[cat].rev += item.subtotal;
      });

      const itemArr = Object.values(itemMap).sort((a, b) => b.qty - a.qty);
      const catArr = Object.values(catMap).sort((a, b) => b.rev - a.rev);

      const bestSelling = itemArr.length > 0 ? itemArr[0].name : '-';

      setStats({
        revenue: totalRevenue,
        orders: totalOrders,
        customers: uniqueCustomers,
        aov,
        bestSelling
      });

      setItemBreakdown(itemArr);
      setCategoryBreakdown(catArr);

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center p-8 bg-slate-50">
        <div className="text-brand-500 font-bold text-xl animate-pulse">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-slate-50 min-h-full">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-slate-800">Today's Dashboard</h1>
        <p className="text-slate-500 font-medium">Summary for {new Date().toLocaleDateString()}</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        <StatCard title="Revenue" value={`₹${stats.revenue.toFixed(2)}`} icon={<DollarSign />} color="text-green-600" bg="bg-green-100" />
        <StatCard title="Orders" value={stats.orders} icon={<ShoppingBag />} color="text-brand-600" bg="bg-brand-100" />
        <StatCard title="AOV" value={`₹${stats.aov.toFixed(2)}`} icon={<Activity />} color="text-blue-600" bg="bg-blue-100" />
        <StatCard title="Customers" value={stats.customers} icon={<Users />} color="text-purple-600" bg="bg-purple-100" />
        <StatCard title="Top Item" value={stats.bestSelling} icon={<TrendingUp />} color="text-rose-600" bg="bg-rose-100" isText />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Category Breakdown */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col">
          <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2 border-b border-slate-100 pb-4">
            <TrendingUp className="text-brand-500" />
            Category Revenue
          </h2>
          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-400 py-8 font-medium">No sales data for today</div>
          ) : (
            <div className="space-y-4">
              {categoryBreakdown.map(cat => (
                <div key={cat.category} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors">
                  <span className="font-semibold text-slate-700">{cat.category}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-slate-500 font-medium text-right w-16">{cat.qty} sold</span>
                    <span className="font-bold text-slate-800 w-24 text-right">₹{cat.rev.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Item Breakdown */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full max-h-[500px]">
          <div className="p-6 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <ShoppingBag className="text-brand-500" />
              Item Sales
            </h2>
          </div>
          <div className="overflow-y-auto p-0 flex-1 hide-scrollbar">
            {itemBreakdown.length === 0 ? (
              <div className="flex-1 h-full flex items-center justify-center text-slate-400 py-8 font-medium">No sales data for today</div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="p-4 py-3 font-semibold text-slate-500 tracking-wider text-xs uppercase">Item</th>
                    <th className="p-4 py-3 font-semibold text-slate-500 tracking-wider text-xs uppercase text-center">Qty</th>
                    <th className="p-4 py-3 font-semibold text-slate-500 tracking-wider text-xs uppercase text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {itemBreakdown.map((item, i) => (
                    <tr key={item.name} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 py-3 font-bold text-slate-700 text-sm flex items-center gap-3">
                        <span className="text-xs text-slate-400 font-mono w-4">{i + 1}.</span>
                        <span className="truncate">{item.name}</span>
                      </td>
                      <td className="p-4 py-3 text-center text-slate-600 font-medium text-sm">{item.qty}</td>
                      <td className="p-4 py-3 text-right font-black text-slate-800 text-sm">₹{item.rev.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color, bg, isText }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-2.5 rounded-xl ${bg} ${color}`}>
          {icon}
        </div>
        <span className="text-slate-500 font-bold uppercase tracking-wider text-xs">{title}</span>
      </div>
      <div className={`font-black text-slate-800 truncate ${isText ? 'text-xl leading-tight' : 'text-3xl'}`}>
        {value}
      </div>
    </div>
  );
}
