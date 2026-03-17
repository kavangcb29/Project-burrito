import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Users, Search, Award } from 'lucide-react';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      // We need customers + their orders to calculate stats like LTV and frequency
      const { data, error } = await supabase
        .from('customers')
        .select(`
          id,
          name,
          phone_number,
          created_at,
          orders (
            id,
            total_amount,
            created_at,
            status
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Process stats for each customer
      const processedCustomers = (data || []).map(cust => {
        const completedOrders = cust.orders.filter(o => o.status === 'COMPLETED');
        const totalOrders = completedOrders.length;
        const totalSpent = completedOrders.reduce((sum, o) => sum + o.total_amount, 0);
        
        let firstVisit = cust.created_at;
        let lastVisit = cust.created_at;

        if (totalOrders > 0) {
          const sortedDates = completedOrders.map(o => new Date(o.created_at)).sort((a,b) => a - b);
          firstVisit = sortedDates[0];
          lastVisit = sortedDates[sortedDates.length - 1];
        }

        return {
          ...cust,
          totalOrders,
          totalSpent,
          firstVisit,
          lastVisit
        };
      });

      setCustomers(processedCustomers);
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.phone_number.includes(searchQuery)
  );

  return (
    <div className="p-8 bg-slate-50 min-h-full flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800">Customers</h1>
          <p className="text-slate-500 font-medium mt-1">Manage CRM and view customer lifetime stats.</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Search Name or Phone..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-sm transition-all shadow-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex-1 flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center p-12 text-brand-500 font-bold text-xl animate-pulse">
            Loading customers...
          </div>
        ) : (
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider">Customer Info</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-center">Total Orders</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-right">Lifetime Spent</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider">First Visit</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider">Last Visit</th>
                  <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.length === 0 ? (
                  <tr><td colSpan="6" className="p-12 text-center text-slate-400 font-medium">No customers found.</td></tr>
                ) : (
                  filteredCustomers.map(cust => (
                    <tr key={cust.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-slate-800">{cust.name}</div>
                        <div className="text-sm text-slate-500 font-mono mt-0.5">{cust.phone_number}</div>
                      </td>
                      <td className="p-4 text-center font-bold text-slate-700">{cust.totalOrders}</td>
                      <td className="p-4 text-right font-black text-brand-600">₹{cust.totalSpent.toFixed(2)}</td>
                      <td className="p-4 font-medium text-slate-600 text-sm">
                        {new Date(cust.firstVisit).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="p-4 font-medium text-slate-600 text-sm">
                        {new Date(cust.lastVisit).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="p-4 text-center">
                        {cust.totalOrders >= 5 ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700 border border-purple-200 shadow-sm">
                            <Award className="w-3.5 h-3.5" /> VIP
                          </span>
                        ) : (
                          <span className="px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                            Standard
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
