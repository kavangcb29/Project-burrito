import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Edit2, Check, X as CloseIcon, Trash2 } from 'lucide-react';
import Modal from '../components/Modal';

export default function MenuManagement() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    is_available: true
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('menu_items')
      .select('*')
      .order('category', { ascending: true })
      .order('name', { ascending: true });

    if (error) console.error('Error fetching menu items:', error);
    else setItems(data || []);
    setLoading(false);
  };

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        name: item.name,
        category: item.category,
        price: item.price.toString(),
        is_available: item.is_available
      });
    } else {
      setEditingItem(null);
      setFormData({
        name: '',
        category: 'Burrito',
        price: '',
        is_available: true
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const payload = {
      name: formData.name,
      category: formData.category,
      price: parseFloat(formData.price),
      is_available: formData.is_available
    };

    try {
      if (editingItem) {
        const { error } = await supabase
          .from('menu_items')
          .update(payload)
          .eq('id', editingItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('menu_items')
          .insert([payload]);
        if (error) throw error;
      }
      
      handleCloseModal();
      fetchItems();
    } catch (err) {
      alert('Error saving item: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleAvailability = async (id, currentStatus) => {
    try {
      const { error } = await supabase
        .from('menu_items')
        .update({ is_available: !currentStatus })
        .eq('id', id);
      if (error) throw error;
      fetchItems();
    } catch (err) {
      alert('Error updating status: ' + err.message);
    }
  };

  const handleDelete = async () => {
    if (!editingItem) return;
    
    if (window.confirm(`Are you sure you want to completely delete "${editingItem.name}"? This action cannot be undone.`)) {
      setIsSubmitting(true);
      try {
        // Also need to delete order_items referencing this or set them to null.
        // Thanks to ON DELETE SET NULL in our schema, this is safe to do.
        const { error } = await supabase
          .from('menu_items')
          .delete()
          .eq('id', editingItem.id);
          
        if (error) throw error;
        
        handleCloseModal();
        fetchItems();
      } catch (err) {
        alert('Error deleting item: ' + err.message);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  if (loading) return <div className="p-8 flex items-center justify-center h-full bg-slate-50"><div className="text-brand-500 font-bold text-xl animate-pulse">Loading Menu...</div></div>;

  return (
    <div className="p-8 bg-slate-50 min-h-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800">Menu Management</h1>
          <p className="text-slate-500 font-medium mt-1">Add, edit, or toggle availability of POS items.</p>
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="bg-brand-500 hover:bg-brand-600 active:scale-95 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-lg shadow-brand-500/30 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Item
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider">Item Name</th>
              <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider">Category</th>
              <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-right">Price</th>
              <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-center">Status</th>
              <th className="p-4 font-semibold text-slate-500 text-xs uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan="5" className="p-12 text-center text-slate-400 font-medium">No items found. Add some!</td></tr>
            ) : (
              items.map(item => (
                <tr key={item.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 font-bold text-slate-800">{item.name}</td>
                  <td className="p-4">
                    <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                      {item.category}
                    </span>
                  </td>
                  <td className="p-4 text-right font-black text-slate-800">₹{item.price.toFixed(2)}</td>
                  <td className="p-4 text-center">
                    <button 
                      onClick={() => toggleAvailability(item.id, item.is_available)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                        item.is_available 
                          ? 'bg-green-100 text-green-700 hover:bg-green-200 shadow-sm shadow-green-100' 
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200 shadow-sm'
                      }`}
                    >
                      {item.is_available ? <><Check className="w-3.5 h-3.5" /> Active</> : <><CloseIcon className="w-3.5 h-3.5" /> Hidden</>}
                    </button>
                  </td>
                  <td className="p-4 text-right">
                    <button 
                      onClick={() => handleOpenModal(item)}
                      className="p-2 text-slate-400 hover:text-brand-500 hover:bg-brand-50 rounded-lg transition-colors cursor-pointer"
                      title="Edit Item"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={handleCloseModal} 
        title={editingItem ? 'Edit Menu Item' : 'Add New Item'}
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Item Name</label>
            <input 
              type="text" 
              required
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
              placeholder="e.g. Super Nachos"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Category</label>
              <input 
                type="text" 
                required
                list="categories-list"
                value={formData.category}
                onChange={e => setFormData({...formData, category: e.target.value})}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                placeholder="Burritos, Drinks..."
              />
              <datalist id="categories-list">
                <option value="Burrito" />
                <option value="Nachos" />
                <option value="Extras" />
                <option value="Drinks" />
              </datalist>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Price (₹)</label>
              <input 
                type="number" 
                step="0.01"
                min="0"
                required
                value={formData.price}
                onChange={e => setFormData({...formData, price: e.target.value})}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                placeholder="0.00"
              />
            </div>
          </div>
          <label className="flex items-center gap-3 cursor-pointer mt-4 bg-slate-50 p-4 rounded-xl border border-slate-100 hover:bg-slate-100 transition-colors">
            <input 
              type="checkbox" 
              checked={formData.is_available}
              onChange={e => setFormData({...formData, is_available: e.target.checked})}
              className="w-4 h-4 text-brand-500 rounded border-slate-300 focus:ring-brand-500 transition-colors cursor-pointer"
            />
            <span className="text-sm font-semibold text-slate-700">Item is available for sale</span>
          </label>
          <div className="pt-4 border-t border-slate-100 flex justify-between gap-3">
            <div>
              {editingItem && (
                <button 
                  type="button" 
                  onClick={handleDelete}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 text-rose-600 bg-rose-50 hover:bg-rose-100 font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  title="Delete Item"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              )}
            </div>
            <div className="flex gap-3">
              <button 
                type="button" 
                onClick={handleCloseModal}
                className="px-5 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition-colors border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed shadow-md shadow-brand-500/20 active:scale-95 cursor-pointer"
              >
                {isSubmitting ? 'Saving...' : 'Save Item'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
