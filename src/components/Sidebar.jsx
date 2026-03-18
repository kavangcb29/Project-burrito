import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Grid, ListOrdered, Users, Settings, LogOut, Utensils } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function Sidebar() {
  const navigate = useNavigate();
  const links = [
    { to: '/', icon: <Grid />, label: 'POS' },
    { to: '/dashboard', icon: <Home />, label: 'Dashboard' },
    { to: '/menu', icon: <Utensils />, label: 'Menu' },
    { to: '/orders', icon: <ListOrdered />, label: 'Orders' },
    { to: '/customers', icon: <Users />, label: 'Customers' },
    { to: '/settings', icon: <Settings />, label: 'Settings' },
  ];

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <div className="w-20 md:w-64 bg-slate-900 text-slate-100 h-screen flex flex-col justify-between shrink-0">
      <div>
        <div className="p-4 flex items-center justify-center md:justify-start">
          <span className="text-brand-500 font-bold text-2xl hidden md:block">Project burrito</span>
          <span className="text-brand-500 font-bold text-2xl md:hidden">BP</span>
        </div>
        <nav className="mt-8 flex flex-col gap-2 px-2">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-4 p-3 rounded-xl transition-colors ${
                  isActive ? 'bg-brand-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              {link.icon}
              <span className="hidden md:inline font-medium">{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="p-4">
        <button 
          onClick={handleLogout}
          className="flex items-center gap-4 p-3 rounded-xl w-full text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
        >
          <LogOut />
          <span className="hidden md:inline font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
}
