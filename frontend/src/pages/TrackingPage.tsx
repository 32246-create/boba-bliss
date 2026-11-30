import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Clock, ChefHat, Truck, CheckCircle2, XCircle, Package } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Order } from '../types';
import { useStore } from '../context/StoreContext';

const STEPS = [
  { key: 'pending', label: 'รอรับออเดอร์', sub: 'Order Received', icon: Clock },
  { key: 'preparing', label: 'กำลังเตรียมเครื่องดื่ม', sub: 'Crafting Your Tea', icon: ChefHat },
  { key: 'delivering', label: 'กำลังจัดส่ง', sub: 'Out for Delivery / Ready', icon: Truck },
  { key: 'completed', label: 'สำเร็จแล้ว', sub: 'Completed', icon: CheckCircle2 },
];

export const TrackingPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { realtimeTick, notify } = useStore();
  const initialOrder = searchParams.get('order') || '';

  const [orderInput, setOrderInput] = useState(initialOrder);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchOrder = useCallback(async (num: string, silent = false) => {
    if (!num.trim()) return;
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch<{ order: Order }>(`/api/orders/track/${encodeURIComponent(num.trim())}`);
      setOrder(res.order);
    } catch (e: any) {
      if (!silent) {
        setOrder(null);
        notify(e.message || 'Order not found', 'error');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (initialOrder) {
      fetchOrder(initialOrder);
    }
  }, [initialOrder, fetchOrder]);

  // Live refresh when Admin updates order status
  useEffect(() => {
    if (order?.order_number) {
      fetchOrder(order.order_number, true);
    }
  }, [realtimeTick, order?.order_number, fetchOrder]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderInput.trim()) return;
    setSearchParams({ order: orderInput.trim() });
    fetchOrder(orderInput.trim());
  };

  const currentIndex = order ? STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center space-y-3">
        <span className="text-xs uppercase tracking-[0.25em] text-gold-400">Live Status</span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold gold-gradient-text">
          Order Tracking
        </h1>
        <p className="text-sm text-champagne/65">
          Enter your Boba Bliss order number (e.g. <span className="text-gold-400 font-mono">BB-20261130-1002</span>) to track in real time.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-3 max-w-xl mx-auto">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gold-500/70 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            value={orderInput}
            onChange={(e) => setOrderInput(e.target.value)}
            placeholder="BB-XXXXXXXX-XXXX"
            className="w-full pl-11 pr-4 py-3.5 rounded-full bg-white/[0.04] border border-gold-500/30 text-sm text-champagne focus:outline-none focus:border-gold-400"
          />
        </div>
        <button type="submit" disabled={loading} className="gold-btn px-7 py-3.5 rounded-full text-sm">
          {loading ? 'Searching...' : 'Track'}
        </button>
      </form>

      {order && (
        <div className="luxury-card rounded-3xl p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <div className="text-xs text-champagne/55 uppercase tracking-wider">Order Number</div>
              <div className="font-mono text-2xl font-bold text-gold-400">{order.order_number}</div>
              <div className="text-xs text-champagne/55 mt-1">
                {order.customer_name} • {order.delivery_method === 'pickup' ? 'Store Pickup' : order.delivery_address}
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold uppercase bg-gold-500/15 border border-gold-500/40 text-gold-400">
                Payment: {order.payment_status}
              </span>
              <div className="text-xl font-bold text-champagne mt-2">฿{order.total.toFixed(2)}</div>
            </div>
          </div>

          {order.status === 'cancelled' ? (
            <div className="flex items-center gap-3 p-5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300">
              <XCircle className="w-6 h-6 shrink-0" />
              <div>
                <div className="font-semibold">Order Cancelled</div>
                <div className="text-xs opacity-80">This order has been cancelled. Please contact concierge if you need assistance.</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {STEPS.map((step, idx) => {
                const done = idx <= currentIndex;
                const active = idx === currentIndex;
                const Icon = step.icon;
                return (
                  <div
                    key={step.key}
                    className={`p-4 rounded-2xl border transition ${
                      active
                        ? 'bg-gold-500/20 border-gold-400 shadow-gold'
                        : done
                        ? 'bg-gold-500/10 border-gold-500/40'
                        : 'bg-white/[0.02] border-white/10 opacity-45'
                    }`}
                  >
                    <Icon className={`w-6 h-6 mb-2 ${done ? 'text-gold-400' : 'text-champagne/50'}`} />
                    <div className="text-sm font-semibold text-champagne">{step.label}</div>
                    <div className="text-[11px] text-champagne/60">{step.sub}</div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Items */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2 text-sm font-semibold text-gold-300">
              <Package className="w-4 h-4" /> Order Items
            </div>
            {order.items.map((it) => (
              <div key={it.id} className="flex items-center justify-between text-sm bg-white/[0.02] rounded-2xl p-3.5 border border-white/5">
                <div>
                  <div className="font-medium text-champagne">
                    {it.quantity}× {it.product_name}
                  </div>
                  <div className="text-xs text-champagne/55">
                    Sweet {it.sweetness} • {it.ice_level}
                    {it.toppings && it.toppings.length > 0 ? ` • +${it.toppings.join(', ')}` : ''}
                  </div>
                </div>
                <div className="font-semibold text-gold-400">฿{it.line_total.toFixed(0)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
