import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Minus, Search, User, Receipt, Phone } from 'lucide-react';
import ReceiptModal from '../components/ReceiptModal';

export default function PosScreen() {
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [cart, setCart] = useState([]);
  const [receiptData, setReceiptData] = useState(null);
  
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerId, setCustomerId] = useState(null);
  const [loadingCustomer, setLoadingCustomer] = useState(false);
  
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    fetchMenuItems();
  }, []);

  useEffect(() => {
    if (customerPhone.length >= 10) {
      checkCustomer(customerPhone);
    } else {
      setCustomerId(null);
      setCustomerName('');
    }
  }, [customerPhone]);

  const fetchMenuItems = async () => {
    const { data, error } = await supabase
      .from('menu_items')
      .select('*')
      .eq('is_available', true)
      .order('category', { ascending: true })
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching menu:', error);
      return;
    }
    setMenuItems(data);
    const uniqueCategories = ['All', ...new Set(data.map(item => item.category))];
    setCategories(uniqueCategories);
  };

  const checkCustomer = async (phone) => {
    setLoadingCustomer(true);
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('phone_number', phone)
      .single();
      
    if (data) {
      setCustomerId(data.id);
      setCustomerName(data.name);
    } else {
      setCustomerId(null);
      // keep whatever name user typed if any
    }
    setLoadingCustomer(false);
  };

  const filteredMenu = menuItems.filter(item => {
    const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const addToCart = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = item.qty + delta;
        return newQty > 0 ? { ...item, qty: newQty } : item;
      }
      return item;
    }));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const tax = subtotal * 0.05; // Assuming 5% tax
  const total = subtotal + tax;

  const handleCheckout = async () => {
    if (cart.length === 0) return alert('Cart is empty!');
    setIsProcessing(true);

    try {
      let finalCustomerId = customerId;
      
      // Upsert customer if phone is entered but no ID found
      if (!customerId && customerPhone.length >= 10) {
        const { data: newCust, error: custErr } = await supabase
          .from('customers')
          .insert([{ phone_number: customerPhone, name: customerName || 'Walk-in' }])
          .select()
          .single();
          
        if (custErr) throw custErr;
        finalCustomerId = newCust.id;
      }

      // Generate Bill Number
      const dateStr = new Date().toISOString().slice(0,10).replace(/-/g, '');
      const { count } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date().toISOString().slice(0,10));
      
      const billNo = `BN-${dateStr}-${(count + 1).toString().padStart(3, '0')}`;

      // Insert Order
      const { data: orderData, error: orderErr } = await supabase
        .from('orders')
        .insert([{
          bill_number: billNo,
          customer_id: finalCustomerId,
          subtotal: subtotal,
          tax: tax,
          total_amount: total,
          payment_method: 'CASH', // default for MVP
          status: 'COMPLETED'
        }])
        .select()
        .single();

      if (orderErr) throw orderErr;

      // Insert Order Items
      const orderItemsToInsert = cart.map(item => ({
        order_id: orderData.id,
        menu_item_id: item.id,
        quantity: item.qty,
        unit_price: item.price,
        subtotal: item.price * item.qty
      }));

      const { error: itemsErr } = await supabase
        .from('order_items')
        .insert(orderItemsToInsert);

      if (itemsErr) throw itemsErr;

      setReceiptData({
        billNo: billNo,
        items: [...cart],
        subtotal: subtotal,
        tax: tax,
        total: total,
        customerName: customerName || 'Walk-in'
      });
      
      // Reset POS state
      setCart([]);
      setCustomerPhone('');
      setCustomerName('');
      setCustomerId(null);
      
    } catch (err) {
      console.error('Checkout error:', err);
      alert('Error during checkout: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex h-full bg-pos-grid-bg">
      {/* Left side: Menu Database Items */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header / Search input */}
        <div className="bg-white p-4 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.05)] z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Menu</h2>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search items..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-sm transition-all placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Categories Filter */}
        <div className="p-4 overflow-x-auto whitespace-nowrap hide-scrollbar flex gap-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-5 py-2 rounded-full font-medium text-sm transition-colors cursor-pointer select-none ${
                activeCategory === cat 
                  ? 'bg-slate-800 text-white shadow-md' 
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 shadow-sm'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid Display */}
        <div className="flex-1 overflow-y-auto p-4 pt-0">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredMenu.map(item => (
              <div 
                key={item.id}
                onClick={() => addToCart(item)}
                className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 cursor-pointer hover:shadow-lg hover:-translate-y-1 hover:border-brand-300 transition-all active:scale-95 flex flex-col h-36 justify-between select-none"
              >
                <div>
                  <div className="text-[10px] font-bold text-brand-500 uppercase tracking-widest mb-1">{item.category}</div>
                  <div className="font-bold text-slate-800 leading-tight text-sm md:text-base line-clamp-2">{item.name}</div>
                </div>
                <div className="font-black text-brand-600 text-lg">₹{item.price.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right side: Cart Summary */}
      <div className="w-80 md:w-96 bg-white shadow-[-4px_0_20px_-5px_rgba(0,0,0,0.1)] flex flex-col z-20 shrink-0">
        
        {/* Customer Information Panel */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-5 h-5 text-brand-500" />
            <h3 className="font-bold text-slate-800 text-sm">Customer Info</h3>
          </div>
          <div className="space-y-3">
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input 
                type="tel"
                placeholder="Phone (10 digits)"
                value={customerPhone}
                onChange={e => setCustomerPhone(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none transition-all placeholder:text-slate-400"
              />
            </div>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input 
                type="text"
                placeholder="Name"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none transition-all placeholder:text-slate-400"
              />
              {loadingCustomer && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] uppercase tracking-wider font-bold text-brand-500">Checking...</span>}
            </div>
          </div>
        </div>

        {/* Selected Items / Cart */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-300 space-y-3">
              <Receipt className="w-16 h-16 opacity-40 shrink-0" />
              <p className="font-medium text-sm">Add items from menu</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="flex flex-col gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex justify-between items-start gap-2">
                  <div className="font-semibold text-slate-800 text-sm leading-tight">{item.name}</div>
                  <div className="font-black text-slate-800 whitespace-nowrap">₹{(item.price * item.qty).toFixed(2)}</div>
                </div>
                <div className="flex justify-between items-center">
                  <div className="text-xs text-slate-500 font-medium">₹{item.price.toFixed(2)} each</div>
                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg p-1 shadow-sm">
                    <button onClick={() => updateQty(item.id, -1)} className="p-1 hover:bg-slate-100 rounded-md text-slate-600 transition-colors cursor-pointer">
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-bold w-6 text-center text-slate-800 text-sm">{item.qty}</span>
                    <button onClick={() => updateQty(item.id, 1)} className="p-1 hover:bg-slate-100 rounded-md text-slate-600 transition-colors cursor-pointer">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Action / Checkout Panel */}
        <div className="p-5 border-t border-slate-100 bg-white">
          <div className="space-y-2.5 mb-5">
            <div className="flex justify-between text-slate-500 text-sm font-medium">
              <span>Subtotal</span>
              <span className="text-slate-700">₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-500 text-sm font-medium">
              <span>Tax (5%)</span>
              <span className="text-slate-700">₹{tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xl font-black text-slate-800 pt-3 border-t border-slate-100">
              <span>Total</span>
              <span className="text-brand-600">₹{total.toFixed(2)}</span>
            </div>
          </div>
          
          <button 
            disabled={cart.length === 0 || isProcessing}
            onClick={handleCheckout}
            className="w-full bg-brand-500 hover:bg-brand-600 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl shadow-[0_8px_20px_-6px_rgba(249,115,22,0.4)] disabled:shadow-none active:scale-[0.98] transition-all text-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            {isProcessing ? 'Processing Bill...' : `Charge ₹${total.toFixed(2)}`}
          </button>
        </div>

      </div>
      
      <ReceiptModal 
        isOpen={!!receiptData} 
        onClose={() => setReceiptData(null)} 
        orderDetails={receiptData} 
      />
    </div>
  );
}
