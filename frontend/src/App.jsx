import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import Navbar         from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Home            from './pages/Home';
import AuctionDetail   from './pages/AuctionDetail';
import Login           from './pages/Login';
import Register        from './pages/Register';
import MyBids          from './pages/MyBids';
import AdminDashboard  from './pages/AdminDashboard';
import NotFound        from './pages/NotFound';

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { fontSize: '13px', borderRadius: '10px', fontWeight: '500' },
        }}
      />
      <Navbar />
      <main>
        <Routes>
          <Route path="/"            element={<Home />} />
          <Route path="/auctions/:id" element={<AuctionDetail />} />
          <Route path="/login"       element={<Login />} />
          <Route path="/register"    element={<Register />} />
          <Route
            path="/my-bids"
            element={<ProtectedRoute><MyBids /></ProtectedRoute>}
          />
          <Route
            path="/admin"
            element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>}
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
