import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

const SEED_DATA = [
  { name: 'Classic Burrito', category: 'Burritos', price: 8.99, is_available: true },
  { name: 'Spicy Chicken Burrito', category: 'Burritos', price: 9.99, is_available: true },
  { name: 'Veggie Nachos', category: 'Nachos', price: 7.99, is_available: true },
  { name: 'Loaded Beef Nachos', category: 'Nachos', price: 10.99, is_available: true },
  { name: 'Extra Guacamole', category: 'Sides', price: 2.00, is_available: true },
  { name: 'Soda', category: 'Drinks', price: 1.50, is_available: true },
];

export default function InitialSetup() {
  const [loading, setLoading] = useState(true);
  const [needsSeed, setNeedsSeed] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    checkDatabase();
  }, []);

  const checkDatabase = async () => {
    try {
      const { count, error } = await supabase
        .from('menu_items')
        .select('*', { count: 'exact', head: true });

      if (error) throw error;

      if (count === 0) {
        setNeedsSeed(true);
      } else {
        setMessage('Database is already seeded.');
        setTimeout(() => navigate('/'), 2000);
      }
    } catch (err) {
      console.error('Error checking database:', err);
      setMessage('Error connecting to database. Please check your Supabase configuration and ensure tables are created.');
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setMessage('Seeding database...');
    try {
      const { error } = await supabase.from('menu_items').insert(SEED_DATA);
      if (error) throw error;
      setMessage('Database seeded successfully!');
      setTimeout(() => navigate('/'), 2000);
    } catch (err) {
      console.error('Error seeding database:', err);
      setMessage('Error seeding database: ' + err.message);
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-brand-500 font-bold text-xl animate-pulse">Checking database status...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-slate-100 text-center">
        <h1 className="text-3xl font-black text-brand-500 mb-4">Initial Setup</h1>
        
        {needsSeed && !seeding && !message.includes('successfully') ? (
          <div>
            <p className="text-slate-600 mb-6">Your menu database is currently empty. Would you like to seed it with standard Burritos and Nachos data?</p>
            <button
              onClick={handleSeed}
              className="w-full bg-brand-500 hover:bg-brand-600 active:scale-[0.98] text-white font-semibold flex items-center justify-center py-3 px-4 rounded-xl transition-all shadow-lg shadow-brand-500/30"
            >
              Seed Database
            </button>
          </div>
        ) : (
          <div className="text-slate-600 font-medium">
            {message}
          </div>
        )}
      </div>
    </div>
  );
}
