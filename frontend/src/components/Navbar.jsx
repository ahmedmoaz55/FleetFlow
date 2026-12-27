import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CarFront, LayoutDashboard, LogOut, Menu, ShoppingCart, X } from 'lucide-react';
import { logout } from '../store/slices/authSlice';

export default function Navbar() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const cartCount = useSelector((state) => state.cart.items.reduce((total, item) => total + item.quantity, 0));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    dispatch(logout());
    navigate('/fleet');
  };

  const accountLink = user?.role === 'admin'
    ? { to: '/admin', label: 'Admin', icon: <LayoutDashboard className="h-4 w-4 text-blue-400" /> }
    : { to: '/dashboard', label: 'My bookings' };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-900">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-3 px-3 sm:px-6 lg:px-8">
        <div className="flex shrink-0 items-center gap-2">
          <div className="rounded-lg bg-blue-600 p-1.5 text-white shadow-lg shadow-blue-500/30 sm:p-2">
            <CarFront className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <Link to="/" className="whitespace-nowrap text-base font-bold tracking-wide text-white sm:text-xl sm:tracking-wider">
            DriveSync<span className="ml-1 text-blue-500">Fleet</span>
          </Link>
        </div>

        <nav aria-label="Main navigation" className="ml-auto hidden items-center gap-4 md:flex lg:gap-6">
          <Link to="/fleet" className="font-medium text-slate-300 transition-colors hover:text-blue-400">
            Fleet Catalog
          </Link>
          {user && (
            <Link to={accountLink.to} className="flex items-center gap-1 font-medium text-slate-300 transition-colors hover:text-blue-400">
              {accountLink.icon}
              {accountLink.label}
            </Link>
          )}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-4 md:gap-2">
          <Link
            to="/cart"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={`Shopping cart, ${cartCount} items`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute right-0 top-0 min-w-5 rounded-full bg-blue-500 px-1 text-center text-xs font-bold leading-5 text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="hidden items-center gap-3 md:flex">
              <span className="hidden max-w-36 truncate text-sm text-slate-300 lg:inline">{user.name}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-red-400/60 hover:text-red-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex lg:gap-3">
              <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white">
                Sign in
              </Link>
              <Link to="/register" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-500">
                Get started
              </Link>
            </div>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav id="mobile-navigation" aria-label="Mobile navigation" className="border-t border-slate-800 bg-slate-900 px-3 py-3 md:hidden">
          <div className="mx-auto grid max-w-7xl gap-1 sm:px-3">
            <Link to="/fleet" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-slate-200 hover:bg-slate-800">
              Fleet catalog
            </Link>
            {user ? (
              <>
                <Link to={accountLink.to} onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-200 hover:bg-slate-800">
                  {accountLink.icon}
                  {accountLink.label}
                </Link>
                <div className="border-t border-slate-800 px-3 pt-3">
                  <p className="truncate text-xs text-slate-400">{user.name}</p>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 inline-flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 border-t border-slate-800 pt-3">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center justify-center rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-200 hover:bg-slate-800">
                  Sign in
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-500">
                  Get started
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
