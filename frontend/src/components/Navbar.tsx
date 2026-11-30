import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, User as UserIcon, ShieldCheck, Menu, X, Sparkles } from 'lucide-react';
import { BrandLogo } from './Logo';
import { useStore } from '../context/StoreContext';

export const Navbar: React.FC = () => {
  const { user, cart, setIsCartOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/menu', label: 'Menu' },
    { to: '/track', label: 'Track Order' },
    { to: '/about', label: 'About Us' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 border-b border-gold-500/15 bg-[#0A0A0A]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link to="/" className="hover:opacity-95 transition">
          <BrandLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`text-sm tracking-wide transition-colors relative py-1 ${
                isActive(link.to)
                  ? 'text-gold-400 font-medium'
                  : 'text-champagne/75 hover:text-gold-300'
              }`}
            >
              {link.label}
              {isActive(link.to) && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-gold-500 to-transparent" />
              )}
            </Link>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-gold-500/15 border border-gold-500/40 text-gold-400 hover:bg-gold-500/25 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin
            </Link>
          )}

          <Link
            to={user ? '/account' : '/auth'}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm border border-gold-500/25 bg-white/[0.03] hover:border-gold-500/60 text-champagne transition"
          >
            <UserIcon className="w-4 h-4 text-gold-400" />
            <span className="hidden sm:inline">{user ? user.name.split(' ')[0] : 'Sign In'}</span>
          </Link>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative inline-flex items-center gap-2 px-4 py-2 rounded-full gold-btn text-xs sm:text-sm"
            aria-label="Open shopping cart"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Bag</span>
            {totalItems > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-black text-gold-400">
                {totalItems}
              </span>
            )}
          </button>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg border border-gold-500/20 text-gold-300"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gold-500/15 bg-[#0E0E10] px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className={`block px-4 py-2.5 rounded-xl text-sm ${
                isActive(link.to)
                  ? 'bg-gold-500/15 text-gold-400 font-medium'
                  : 'text-champagne/80 hover:bg-white/5'
              }`}
            >
              {link.label}
            </Link>
          ))}
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm bg-gold-500/15 text-gold-400"
            >
              <Sparkles className="w-4 h-4" /> Admin Dashboard
            </Link>
          )}
        </div>
      )}
    </header>
  );
};
