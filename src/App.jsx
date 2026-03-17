import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import PosLayout from './components/PosLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import InitialSetup from './pages/InitialSetup';

import PosScreen from './pages/PosScreen';
import Dashboard from './pages/Dashboard';
import MenuManagement from './pages/MenuManagement';
import OrderHistory from './pages/OrderHistory';
import Customers from './pages/Customers';
import Settings from './pages/Settings';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<PosLayout />}>
            <Route index element={<PosScreen />} />
            <Route path="setup" element={<InitialSetup />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="menu" element={<MenuManagement />} />
            <Route path="orders" element={<OrderHistory />} />
            <Route path="customers" element={<Customers />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
