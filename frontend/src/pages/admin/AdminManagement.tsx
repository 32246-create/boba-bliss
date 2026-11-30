import React, { useEffect, useState, useCallback } from 'react';
import { Search, Eye, X, Plus, Trash2, Power, Upload, Save } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { CustomerSummary, Order, Promotion, StoreSettings } from '../../types';
import { useStore } from '../../context/StoreContext';

/* ---------- Customers ---------- */
export const AdminCustomers: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSummary | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);

  const load = useCallback(async () => {
    const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    const res = await apiFetch<{ customers: CustomerSummary[] }>(`/api/admin/customers${q}`);
    setCustomers(res.customers);
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const viewHistory = async (c: CustomerSummary) => {
    setSelectedCustomer(c);
    const res = await apiFetch<{ orders: Order[] }>(`/api/admin/customers/${c.id}/orders`);
    setCustomerOrders(res.orders);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold gold-gradient-text">Customer Management</h1>
        <p className="text-xs text-champagne/55">Member directory and lifetime purchase history</p>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-gold-500/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer name, email, phone..."
          className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/[0.04] border border-white/10 text-sm"
        />
      </div>

      <div className="luxury-card rounded-3xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase text-gold-400/80 bg-white/[0.02]">
            <tr>
              <th className="p-4">Member</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Orders</th>
              <th className="p-4">Total Spent</th>
              <th className="p-4 text-right">History</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-white/[0.02]">
                <td className="p-4">
                  <div className="font-medium text-champagne">{c.name}</div>
                  <div className="text-xs text-champagne/50">{c.email}</div>
                </td>
                <td className="p-4 text-xs text-champagne/75">{c.phone || '-'}</td>
                <td className="p-4">{c.order_count}</td>
                <td className="p-4 font-bold text-gold-400">฿{c.total_spent.toFixed(0)}</td>
                <td className="p-4 text-right">
                  <button onClick={() => viewHistory(c)} className="p-2 rounded-lg border border-white/10 hover:border-gold-400 text-gold-400">
                    <Eye className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-[#121215] border border-gold-500/35 p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-champagne">{selectedCustomer.name}</h3>
              <button onClick={() => setSelectedCustomer(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-2.5">
              {customerOrders.length === 0 ? (
                <p className="text-xs text-champagne/55">No orders yet.</p>
              ) : (
                customerOrders.map((o) => (
                  <div key={o.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex justify-between text-xs">
                    <div>
                      <div className="font-mono font-bold text-gold-400">{o.order_number}</div>
                      <div className="text-champagne/55">{new Date(o.created_at).toLocaleString()} • {o.status}</div>
                    </div>
                    <div className="font-bold text-champagne">฿{o.total.toFixed(0)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------- Promotions ---------- */
export const AdminPromotions: React.FC = () => {
  const { notify, refreshPromotions } = useStore();
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountPercent, setDiscountPercent] = useState(15);
  const [minOrder, setMinOrder] = useState(0);
  const [expiresAt, setExpiresAt] = useState('2026-12-31');

  const load = useCallback(async () => {
    const res = await apiFetch<{ promotions: Promotion[] }>('/api/admin/promotions');
    setPromos(res.promotions);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/promotions', {
        method: 'POST',
        body: JSON.stringify({
          code,
          description,
          discount_percent: discountPercent,
          min_order: minOrder,
          expires_at: expiresAt,
          is_active: true,
        }),
      });
      setCode('');
      setDescription('');
      await load();
      await refreshPromotions();
      notify('Promotion created');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const toggle = async (p: Promotion) => {
    await apiFetch(`/api/admin/promotions/${p.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        code: p.code,
        description: p.description,
        discount_percent: p.discount_percent,
        min_order: p.min_order,
        expires_at: p.expires_at,
        is_active: !p.is_active,
      }),
    });
    await load();
    await refreshPromotions();
    notify('Promotion updated');
  };

  const remove = async (id: number) => {
    await apiFetch(`/api/admin/promotions/${id}`, { method: 'DELETE' });
    await load();
    await refreshPromotions();
    notify('Promotion deleted', 'info');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold gold-gradient-text">Promotion Management</h1>
        <p className="text-xs text-champagne/55">Create discount codes, set expiration dates, and toggle campaigns</p>
      </div>

      <form onSubmit={handleCreate} className="luxury-card rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
        <div>
          <label className="block text-[11px] text-champagne/60 mb-1">Code *</label>
          <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="LUXURY25" className="w-full px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm uppercase" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[11px] text-champagne/60 mb-1">Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Weekend Gold Privilege" className="w-full px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
        </div>
        <div>
          <label className="block text-[11px] text-champagne/60 mb-1">Discount %</label>
          <input type="number" min={1} max={90} required value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value))} className="w-full px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
        </div>
        <div>
          <label className="block text-[11px] text-champagne/60 mb-1">Expires</label>
          <input type="date" required value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
        </div>
        <button type="submit" className="gold-btn py-2.5 px-4 rounded-xl text-xs inline-flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" /> Create
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {promos.map((p) => (
          <div key={p.id} className="luxury-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-lg text-gold-400">{p.code}</span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase ${p.is_active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}`}>
                {p.is_active ? 'Active' : 'Paused'}
              </span>
            </div>
            <div className="text-2xl font-display font-bold text-champagne">{p.discount_percent}% OFF</div>
            <div className="text-xs text-champagne/65">{p.description || 'Special discount'}</div>
            <div className="text-[11px] text-champagne/45">Expires: {p.expires_at} • Min: ฿{p.min_order}</div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => toggle(p)} className="flex-1 py-2 rounded-xl border border-white/10 text-xs hover:border-gold-400 inline-flex items-center justify-center gap-1">
                <Power className="w-3.5 h-3.5" /> {p.is_active ? 'Pause' : 'Activate'}
              </button>
              <button onClick={() => remove(p.id)} className="p-2 rounded-xl border border-white/10 text-red-400 hover:border-red-400">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------- Website Settings ---------- */
export const AdminSettings: React.FC = () => {
  const { settings, refreshSettings, notify } = useStore();
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const uploadAsset = async (field: 'logo_url' | 'banner_url', file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiFetch<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
    setForm((prev) => ({ ...prev, [field]: res.url }));
    notify('Asset uploaded');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ settings: form }),
      });
      await refreshSettings();
      notify('Website settings saved & synced live!');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl font-bold gold-gradient-text">Website Settings</h1>
        <p className="text-xs text-champagne/55">Customize brand logo, hero banner, store details, and contact channels</p>
      </div>

      <div className="luxury-card rounded-3xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-champagne/65 mb-1">Store Name</label>
            <input value={form.store_name || ''} onChange={(e) => setForm({ ...form, store_name: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-champagne/65 mb-1">Tagline</label>
            <input value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-champagne/65 mb-1">Hero Headline</label>
            <input value={form.hero_title || ''} onChange={(e) => setForm({ ...form, hero_title: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-champagne/65 mb-1">Phone Number</label>
            <input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
          </div>
        </div>

        <div>
          <label className="block text-xs text-champagne/65 mb-1">Hero Subtitle</label>
          <textarea rows={2} value={form.hero_subtitle || ''} onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-champagne/65 mb-1">Logo URL (leave blank for crown SVG)</label>
            <div className="flex gap-2">
              <input value={form.logo_url || ''} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} className="flex-1 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs" />
              <label className="px-3 py-2 rounded-xl border border-gold-500/40 text-gold-400 text-xs cursor-pointer inline-flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" />
                <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadAsset('logo_url', e.target.files[0])} className="hidden" />
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs text-champagne/65 mb-1">Hero Banner URL</label>
            <div className="flex gap-2">
              <input value={form.banner_url || ''} onChange={(e) => setForm({ ...form, banner_url: e.target.value })} className="flex-1 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs" />
              <label className="px-3 py-2 rounded-xl border border-gold-500/40 text-gold-400 text-xs cursor-pointer inline-flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" />
                <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadAsset('banner_url', e.target.files[0])} className="hidden" />
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-champagne/65 mb-1">Email</label>
            <input value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-champagne/65 mb-1">LINE Official</label>
            <input value={form.line_id || ''} onChange={(e) => setForm({ ...form, line_id: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-champagne/65 mb-1">Instagram</label>
            <input value={form.instagram || ''} onChange={(e) => setForm({ ...form, instagram: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
          </div>
        </div>

        <div>
          <label className="block text-xs text-champagne/65 mb-1">Store Address</label>
          <input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
        </div>

        <button type="submit" disabled={saving} className="gold-btn px-7 py-3 rounded-full text-sm inline-flex items-center gap-2">
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Website Settings'}</span>
        </button>
      </div>
    </form>
  );
};
