import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Upload, Power, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Product } from '../../types';
import { useStore } from '../../context/StoreContext';

const EMPTY_FORM = {
  name: '',
  name_th: '',
  category: 'Milk Tea' as Product['category'],
  price: 125,
  description: '',
  image_url: '/images/milk-tea.jpg',
  is_bestseller: false,
  is_recommended: false,
  is_active: true,
};

export const AdminProducts: React.FC = () => {
  const { notify, refreshProducts } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch<{ products: Product[] }>('/api/admin/products');
    setProducts(res.products);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      name_th: p.name_th || '',
      category: p.category,
      price: p.price,
      description: p.description,
      image_url: p.image_url,
      is_bestseller: Boolean(p.is_bestseller),
      is_recommended: Boolean(p.is_recommended),
      is_active: Boolean(p.is_active),
    });
    setModalOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
      setForm((f) => ({ ...f, image_url: res.url }));
      notify('Image uploaded');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiFetch(`/api/admin/products/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        notify('Product updated');
      } else {
        await apiFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(form) });
        notify('Product created');
      }
      setModalOpen(false);
      await load();
      await refreshProducts();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const toggleActive = async (p: Product) => {
    try {
      await apiFetch(`/api/admin/products/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: p.name,
          name_th: p.name_th || '',
          category: p.category,
          price: p.price,
          description: p.description,
          image_url: p.image_url,
          is_bestseller: Boolean(p.is_bestseller),
          is_recommended: Boolean(p.is_recommended),
          is_active: !p.is_active,
        }),
      });
      await load();
      await refreshProducts();
      notify(`Product ${!p.is_active ? 'enabled' : 'disabled'}`);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this product permanently?')) return;
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      await load();
      await refreshProducts();
      notify('Product deleted', 'info');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold gold-gradient-text">Product Management</h1>
          <p className="text-xs text-champagne/55">Add, edit, upload images, and toggle availability</p>
        </div>
        <button onClick={openCreate} className="gold-btn px-5 py-2.5 rounded-full text-xs inline-flex items-center gap-2 self-start">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="luxury-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase text-gold-400/80 bg-white/[0.02]">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Category</th>
                <th className="p-4">Price</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 flex items-center gap-3">
                    <img src={p.image_url} alt={p.name} className="w-12 h-12 rounded-xl object-cover border border-gold-500/20" />
                    <div>
                      <div className="font-medium text-champagne">{p.name}</div>
                      <div className="text-xs text-champagne/50">{p.name_th}</div>
                    </div>
                  </td>
                  <td className="p-4 text-xs text-gold-300">{p.category}</td>
                  <td className="p-4 font-semibold text-gold-400">฿{p.price.toFixed(0)}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                        p.is_active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'
                      }`}
                    >
                      {p.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2 whitespace-nowrap">
                    <button onClick={() => toggleActive(p)} className="p-2 rounded-lg border border-white/10 hover:border-gold-400 text-champagne/75" title="Toggle sale status">
                      <Power className="w-4 h-4" />
                    </button>
                    <button onClick={() => openEdit(p)} className="p-2 rounded-lg border border-white/10 hover:border-gold-400 text-gold-400" title="Edit">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(p.id)} className="p-2 rounded-lg border border-white/10 hover:border-red-400 text-red-400" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form onSubmit={handleSave} className="w-full max-w-lg rounded-3xl bg-[#121215] border border-gold-500/35 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-champagne">
                {editingId ? 'Edit Product' : 'New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-champagne/60">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-champagne/65 mb-1">Product Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-champagne/65 mb-1">Thai Name</label>
                <input value={form.name_th} onChange={(e) => setForm({ ...form, name_th: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-champagne/65 mb-1">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as any })} className="w-full px-3.5 py-2.5 rounded-xl bg-[#18181D] border border-white/10 text-sm">
                  <option value="Signature">Signature</option>
                  <option value="Milk Tea">Milk Tea</option>
                  <option value="Matcha">Matcha</option>
                  <option value="Fresh Tea">Fresh Tea</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-champagne/65 mb-1">Price (฿) *</label>
                <input type="number" min={1} required value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs text-champagne/65 mb-1">Description *</label>
              <textarea rows={2} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm" />
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-champagne/65">Product Image</label>
              <div className="flex gap-2">
                <input required value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs" />
                <label className="px-4 py-2.5 rounded-xl border border-gold-500/40 text-gold-400 text-xs cursor-pointer inline-flex items-center gap-1.5 hover:bg-gold-500/10">
                  <Upload className="w-4 h-4" />
                  <span>{uploading ? '...' : 'Upload'}</span>
                  <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_bestseller} onChange={(e) => setForm({ ...form, is_bestseller: e.target.checked })} />
                Best Seller
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_recommended} onChange={(e) => setForm({ ...form, is_recommended: e.target.checked })} />
                Recommended
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                Available for Sale
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button type="button" onClick={() => setModalOpen(false)} className="px-5 py-2.5 rounded-full border border-white/15 text-xs">
                Cancel
              </button>
              <button type="submit" className="gold-btn px-6 py-2.5 rounded-full text-xs">
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
