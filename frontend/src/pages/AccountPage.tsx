import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { User, Package, Heart, KeyRound, LogOut, ExternalLink } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { Order, Product } from '../types';
import { ProductModal } from '../components/ProductModal';

export const AccountPage: React.FC = () => {
  const { user, authLoading, logout, refreshUser, notify, products, favorites, toggleFavorite } = useStore();
  const [tab, setTab] = useState<'profile' | 'orders' | 'favorites' | 'password'>('profile');
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || '');
      setAddress(user.address || '');
      apiFetch<{ orders: Order[] }>('/api/orders/my')
        .then((res) => setOrders(res.orders))
        .catch(() => {});
    }
  }, [user]);

  if (authLoading) {
    return <div className="py-24 text-center text-gold-400">Loading your account...</div>;
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const favProducts = products.filter((p) => favorites.includes(p.id));

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, phone, address }),
      });
      await refreshUser();
      notify('Profile updated');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      notify('Password updated successfully');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-display text-4xl font-bold gold-gradient-text">{user.name}</h1>
          <p className="text-sm text-champagne/60">{user.email}</p>
        </div>
        <button
          onClick={logout}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-red-500/35 text-red-300 text-xs hover:bg-red-500/10 transition self-start"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'profile', label: 'Profile', icon: User },
          { id: 'orders', label: `Order History (${orders.length})`, icon: Package },
          { id: 'favorites', label: `Favorites (${favProducts.length})`, icon: Heart },
          { id: 'password', label: 'Security', icon: KeyRound },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium border transition ${
              tab === t.id
                ? 'gold-btn border-transparent'
                : 'bg-white/[0.03] border-gold-500/20 text-champagne/75 hover:border-gold-500/50'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="luxury-card rounded-3xl p-6 sm:p-8 max-w-xl space-y-4">
          <h2 className="font-display text-2xl font-bold text-champagne">Personal Information</h2>
          <div>
            <label className="block text-xs text-champagne/70 mb-1.5">Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
            />
          </div>
          <div>
            <label className="block text-xs text-champagne/70 mb-1.5">Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
            />
          </div>
          <div>
            <label className="block text-xs text-champagne/70 mb-1.5">Default Delivery Address</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
            />
          </div>
          <button type="submit" className="gold-btn px-7 py-3 rounded-full text-sm">
            Save Changes
          </button>
        </form>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="luxury-card rounded-3xl p-10 text-center text-champagne/60">
              You haven’t placed any orders yet.
            </div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="luxury-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-gold-400">{o.order_number}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] uppercase bg-gold-500/15 border border-gold-500/35 text-gold-300">
                      {o.status}
                    </span>
                  </div>
                  <div className="text-xs text-champagne/55">
                    {new Date(o.created_at).toLocaleString()} • {o.items.length} item(s)
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold text-lg text-champagne">฿{o.total.toFixed(0)}</span>
                  <Link
                    to={`/track?order=${o.order_number}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gold-500/40 text-gold-400 text-xs hover:bg-gold-500/10"
                  >
                    Track <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'favorites' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {favProducts.length === 0 ? (
            <div className="col-span-full luxury-card rounded-3xl p-10 text-center text-champagne/60">
              No saved favorites yet. Tap the heart icon on any drink to save it here.
            </div>
          ) : (
            favProducts.map((p) => (
              <div key={p.id} className="luxury-card rounded-3xl overflow-hidden flex flex-col">
                <img src={p.image_url} alt={p.name} className="h-44 w-full object-cover" />
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-champagne">{p.name}</h3>
                    <div className="text-sm font-bold text-gold-400 mt-1">฿{p.price.toFixed(0)}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedProduct(p)}
                      className="flex-1 gold-btn py-2 rounded-full text-xs"
                    >
                      Order
                    </button>
                    <button
                      onClick={() => toggleFavorite(p.id)}
                      className="p-2 rounded-full border border-gold-500/35 text-gold-400"
                    >
                      <Heart className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'password' && (
        <form onSubmit={changePassword} className="luxury-card rounded-3xl p-6 sm:p-8 max-w-md space-y-4">
          <h2 className="font-display text-2xl font-bold text-champagne">Change Password</h2>
          <div>
            <label className="block text-xs text-champagne/70 mb-1.5">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
            />
          </div>
          <div>
            <label className="block text-xs text-champagne/70 mb-1.5">New Password (min. 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
            />
          </div>
          <button type="submit" className="gold-btn px-7 py-3 rounded-full text-sm">
            Update Password
          </button>
        </form>
      )}

      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
  );
};
