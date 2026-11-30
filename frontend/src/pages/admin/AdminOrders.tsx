import React, { useEffect, useState, useCallback } from 'react';
import { Search, Eye, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Order } from '../../types';
import { useStore } from '../../context/StoreContext';

export const AdminOrders: React.FC = () => {
  const { notify, realtimeTick } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<Order | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (statusFilter !== 'all') params.set('status', statusFilter);
    const res = await apiFetch<{ orders: Order[] }>(`/api/admin/orders?${params.toString()}`);
    setOrders(res.orders);
  }, [search, statusFilter]);

  useEffect(() => {
    load();
  }, [load, realtimeTick]);

  const updateOrder = async (orderId: number, patch: { status?: string; payment_status?: string }) => {
    try {
      const res = await apiFetch<{ order: Order }>(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      if (selected?.id === orderId) setSelected(res.order);
      notify(`Order ${res.order.order_number} updated`);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold gold-gradient-text">Order Management</h1>
        <p className="text-xs text-champagne/55">Real-time order queue, payment verification, and fulfillment</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-gold-500/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, name, phone..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-full bg-[#141418] border border-white/10 text-sm text-champagne"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending (รอรับออเดอร์)</option>
          <option value="preparing">Preparing (กำลังเตรียม)</option>
          <option value="delivering">Delivering (กำลังจัดส่ง)</option>
          <option value="completed">Completed (สำเร็จแล้ว)</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="luxury-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase text-gold-400/80 bg-white/[0.02]">
              <tr>
                <th className="p-4">Order #</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Total</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-mono text-gold-400 font-semibold">{o.order_number}</td>
                  <td className="p-4">
                    <div className="font-medium text-champagne">{o.customer_name}</div>
                    <div className="text-xs text-champagne/50">{o.customer_phone}</div>
                  </td>
                  <td className="p-4 font-bold text-champagne">฿{o.total.toFixed(0)}</td>
                  <td className="p-4">
                    <select
                      value={o.payment_status}
                      onChange={(e) => updateOrder(o.id, { payment_status: e.target.value })}
                      className="px-2.5 py-1 rounded-lg bg-[#18181D] border border-white/10 text-xs"
                    >
                      <option value="pending">pending</option>
                      <option value="paid">paid</option>
                      <option value="failed">failed</option>
                      <option value="refunded">refunded</option>
                    </select>
                  </td>
                  <td className="p-4">
                    <select
                      value={o.status}
                      onChange={(e) => updateOrder(o.id, { status: e.target.value })}
                      className="px-2.5 py-1 rounded-lg bg-[#18181D] border border-gold-500/30 text-xs text-gold-300"
                    >
                      <option value="pending">pending</option>
                      <option value="preparing">preparing</option>
                      <option value="delivering">delivering</option>
                      <option value="completed">completed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                  <td className="p-4 text-right">
                    <button onClick={() => setSelected(o)} className="p-2 rounded-lg border border-white/10 hover:border-gold-400 text-gold-400">
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-[#121215] border border-gold-500/35 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-xl font-bold text-gold-400">{selected.order_number}</h3>
              <button onClick={() => setSelected(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="text-xs text-champagne/70 space-y-1">
              <div>Customer: {selected.customer_name} ({selected.customer_phone})</div>
              <div>Method: {selected.delivery_method} • {selected.delivery_address}</div>
              <div>Payment: {selected.payment_method} ({selected.payment_status})</div>
              {selected.note && <div className="text-gold-300">Note: {selected.note}</div>}
            </div>
            <div className="space-y-2 border-t border-white/10 pt-3">
              {selected.items.map((it) => (
                <div key={it.id} className="flex justify-between text-xs bg-white/[0.03] p-3 rounded-xl">
                  <div>
                    <div className="font-semibold text-champagne">{it.quantity}× {it.product_name}</div>
                    <div className="text-champagne/50">Sweet {it.sweetness} • {it.ice_level} {it.toppings?.length ? `• +${it.toppings.join(', ')}` : ''}</div>
                  </div>
                  <div className="font-bold text-gold-400">฿{it.line_total.toFixed(0)}</div>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-white/10">
              <span className="font-bold text-gold-400 text-lg">Total: ฿{selected.total.toFixed(2)}</span>
              {selected.status !== 'cancelled' && (
                <button
                  onClick={() => updateOrder(selected.id, { status: 'cancelled' })}
                  className="px-4 py-2 rounded-full border border-red-500/40 text-red-300 text-xs hover:bg-red-500/10"
                >
                  Cancel Order
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
