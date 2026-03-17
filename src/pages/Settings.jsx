import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Building2, Key, Mail, DollarSign } from 'lucide-react';

export default function Settings() {
  const [session, setSession] = useState(null);
  const [siteName, setSiteName] = useState(localStorage.getItem('pos_site_name') || 'Burrito & Nachos POS');
  const [currency, setCurrency] = useState(localStorage.getItem('pos_currency') || '₹');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });
  }, []);

  const handleSavePreferences = (e) => {
    e.preventDefault();
    localStorage.setItem('pos_site_name', siteName);
    localStorage.setItem('pos_currency', currency);
    alert('App preferences saved locally!');
  };

  const handleUpdateAuth = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    try {
      if (email && email !== session?.user?.email) {
        const { error } = await supabase.auth.updateUser({ email });
        if (error) throw error;
        alert('Email update confirmation sent. Please check both inboxes.');
        setEmail('');
      }
      
      if (password) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        alert('Password updated successfully. You might need to sign in again.');
        setPassword('');
      }
    } catch (err) {
      alert('Error updating credentials: ' + err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-full">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-slate-800">Settings</h1>
        <p className="text-slate-500 font-medium mt-1">Configure app preferences and admin account.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl">
        
        {/* App Preferences */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden h-fit">
          <div className="p-6 border-b border-slate-100 flex items-center gap-3">
            <div className="p-2.5 bg-brand-100 text-brand-600 rounded-xl">
              <Building2 className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-800">App Preferences</h2>
          </div>
          <div className="p-6 bg-slate-50/30">
            <form onSubmit={handleSavePreferences} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Store Name (Local)</label>
                <input 
                  type="text" 
                  value={siteName}
                  onChange={e => setSiteName(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none transition-all shadow-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Currency Symbol (Local)</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input 
                    type="text" 
                    value={currency}
                    onChange={e => setCurrency(e.target.value)}
                    maxLength={3}
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none transition-all uppercase shadow-sm"
                  />
                </div>
              </div>
              <button 
                type="submit"
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3.5 px-4 rounded-xl transition-all shadow-[0_8px_20px_-6px_rgba(15,23,42,0.4)] active:scale-[0.98] mt-2 cursor-pointer"
              >
                Save Preferences
              </button>
            </form>
          </div>
        </div>

        {/* Security & Account */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden h-fit">
          <div className="p-6 border-b border-slate-100 flex items-center gap-3">
            <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl">
              <Key className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-800">Security & Account</h2>
          </div>
          <div className="p-6 bg-slate-50/30">
            <div className="mb-6 pb-6 border-b border-slate-200/60">
              <p className="text-sm text-slate-500 font-semibold mb-1 uppercase tracking-wider">Current Admin Email</p>
              <p className="font-bold text-slate-800 text-lg">{session?.user?.email || 'Loading...'}</p>
            </div>
            
            <form onSubmit={handleUpdateAuth} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Change Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input 
                    type="email" 
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="New admin email address"
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none transition-all shadow-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Change Password</label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input 
                    type="password" 
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter new password (min 6 chars)"
                    minLength={6}
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none transition-all shadow-sm"
                  />
                </div>
              </div>
              <button 
                type="submit"
                disabled={isUpdating || (!email && !password)}
                className="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-3.5 px-4 rounded-xl transition-all shadow-[0_8px_20px_-6px_rgba(249,115,22,0.4)] active:scale-[0.98] mt-2 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:active:scale-100 cursor-pointer"
              >
                {isUpdating ? 'Updating...' : 'Update Security Settings'}
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
