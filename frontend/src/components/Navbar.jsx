import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { pathname } = useLocation();

  const navLink = (to, label) => (
    <Link
      to={to}
      className={`text-sm font-medium transition-colors ${
        pathname === to ? 'text-emerald-600' : 'text-gray-600 hover:text-gray-900'
      }`}>
      {label}
    </Link>
  );

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <div className="w-7 h-7 bg-emerald-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-xs font-bold">V</span>
          </div>
          <span className="font-bold text-gray-900 text-lg tracking-tight">
            Vutto <span className="text-emerald-600 font-normal">Auctions</span>
          </span>
        </Link>

        {/* Links */}
        <div className="flex items-center gap-5">
          {navLink('/', 'Auctions')}
          {isAdmin && navLink('/admin', 'Admin')}
          {user && navLink('/my-bids', 'My Bids')}

          {user ? (
            <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
              <span className="text-sm text-gray-500 hidden sm:block">{user.name}</span>
              <button
                onClick={logout}
                className="text-sm text-red-500 hover:text-red-700 font-medium transition-colors">
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
              <Link to="/login" className="btn-secondary text-xs py-1.5 px-3">Login</Link>
              <Link to="/register" className="btn-primary text-xs py-1.5 px-3">Register</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
