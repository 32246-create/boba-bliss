import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Truck, Store, QrCode, CreditCard, Banknote, ShieldCheck, ArrowLeft, Tag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { Order } from '../types';

export const CheckoutPage: React.FC = () => {
  const { user, cart, clearCart, notify } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  const initialPromo = (location.state as any)?.promoCode || '';

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [deliveryMethod, setDeliveryMethod] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [paymentMethod, setPaymentMethod] = useState<'promptpay' | 'card' | 'cod'>('promptpay');
  const [promoCode, setPromoCode] = useState(initialPromo);
  const [discountInfo, setDiscountInfo] = useState<{ code: string; discount_amount: number } | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const subtotal = cart.reduce((sum, i) => sum + i.unit_total * i.quantity, 0);
  const discount = discountInfo ? discountInfo.discount_amount : 0;
  const total = Math.max(0, subtotal - discount);

  const applyPromo = async () => {
    if (!promoCode.trim()) return;
    try {
      const res = await apiFetch<{ code: string; discount_amount: number; discount_percent: number }>('/api/promotions/validate', {
        method: 'POST',
        body: JSON.stringify({ code: promoCode.trim(), subtotal }),
      });
      setDiscountInfo({ code: res.code, discount_amount: res.discount_amount });
      notify(`Applied ${res.code} (-${res.discount_percent}%)`);
    } catch (e: any) {
      setDiscountInfo(null);
      notify(e.message, 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      notify('Your cart is empty', 'error');
      return;
    }
    if (deliveryMethod === 'delivery' && !deliveryAddress.trim()) {
      notify('Please enter your delivery address', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        delivery_address: deliveryAddress.trim(),
        delivery_method: deliveryMethod,
        payment_method: paymentMethod,
        promo_code: discountInfo?.code || promoCode.trim(),
        note: note.trim(),
        items: cart.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
          sweetness: item.sweetness,
          ice_level: item.ice_level,
          toppings: item.toppings,
        })),
      };
      const res = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      clearCart();
      notify(`Order ${res.order.order_number} confirmed!`);
      navigate(`/track?order=${res.order.order_number}`);
    } catch (err: any) {
      notify(err.message || 'Failed to place order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-display text-4xl font-bold text-champagne">Your Bag is Empty</h1>
        <p className="text-sm text-champagne/60">Add your favorite Boba Bliss drinks before checking out.</p>
        <Link to="/menu" className="gold-btn inline-block px-8 py-3 rounded-full text-sm">
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link to="/menu" className="inline-flex items-center gap-2 text-xs text-gold-400 hover:underline mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Menu
      </Link>

      <h1 className="font-display text-4xl font-bold gold-gradient-text mb-8">Checkout &amp; Payment</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Contact */}
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-champagne">Customer Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-champagne/70 mb-1.5">Full Name *</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-xs text-champagne/70 mb-1.5">Phone Number *</label>
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="08X-XXX-XXXX"
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>
          </div>

          {/* Delivery Method */}
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-champagne">Receiving Method</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryMethod('delivery')}
                className={`p-4 rounded-2xl border flex items-center gap-3 transition ${
                  deliveryMethod === 'delivery'
                    ? 'bg-gold-500/15 border-gold-400 text-gold-300'
                    : 'bg-white/[0.02] border-white/10 text-champagne/70'
                }`}
              >
                <Truck className="w-5 h-5 text-gold-400" />
                <div className="text-left">
                  <div className="text-sm font-semibold">Delivery</div>
                  <div className="text-[11px] opacity-70">Express courier</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMethod('pickup')}
                className={`p-4 rounded-2xl border flex items-center gap-3 transition ${
                  deliveryMethod === 'pickup'
                    ? 'bg-gold-500/15 border-gold-400 text-gold-300'
                    : 'bg-white/[0.02] border-white/10 text-champagne/70'
                }`}
              >
                <Store className="w-5 h-5 text-gold-400" />
                <div className="text-left">
                  <div className="text-sm font-semibold">Store Pickup</div>
                  <div className="text-[11px] opacity-70">Siam Paragon Flagship</div>
                </div>
              </button>
            </div>

            {deliveryMethod === 'delivery' && (
              <div>
                <label className="block text-xs text-champagne/70 mb-1.5">Delivery Address *</label>
                <textarea
                  rows={2}
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House/Condo number, Street, District, Postal Code"
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-champagne/70 mb-1.5">Special Note (Optional)</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Separate ice, extra napkins..."
                className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-champagne">Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'promptpay', label: 'PromptPay QR', sub: 'Instant verification', icon: QrCode },
                { id: 'card', label: 'Credit / Debit', sub: 'Visa, Mastercard', icon: CreditCard },
                { id: 'cod', label: deliveryMethod === 'pickup' ? 'Pay at Store' : 'Cash on Delivery', sub: 'Pay upon receipt', icon: Banknote },
              ].map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id as any)}
                  className={`p-4 rounded-2xl border text-left space-y-1.5 transition ${
                    paymentMethod === pm.id
                      ? 'bg-gold-500/15 border-gold-400 text-gold-300'
                      : 'bg-white/[0.02] border-white/10 text-champagne/70'
                  }`}
                >
                  <pm.icon className="w-5 h-5 text-gold-400" />
                  <div className="text-sm font-semibold">{pm.label}</div>
                  <div className="text-[11px] opacity-70">{pm.sub}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="luxury-card rounded-3xl p-6 space-y-5 sticky top-24">
            <h2 className="font-display text-2xl font-bold text-champagne">Order Summary</h2>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.cartId} className="flex justify-between gap-3 text-sm border-b border-white/5 pb-3">
                  <div>
                    <div className="font-medium text-champagne">
                      {item.quantity}× {item.product.name}
                    </div>
                    <div className="text-[11px] text-champagne/55">
                      Sweet {item.sweetness} • {item.ice_level}
                      {item.toppings.length > 0 ? ` • +${item.toppings.join(', ')}` : ''}
                    </div>
                  </div>
                  <div className="font-semibold text-gold-400 shrink-0">
                    ฿{(item.unit_total * item.quantity).toFixed(0)}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-gold-500/70 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo code"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-champagne focus:outline-none focus:border-gold-500"
                />
              </div>
              <button
                type="button"
                onClick={applyPromo}
                className="px-4 py-2.5 rounded-xl border border-gold-500/40 text-gold-400 text-xs font-medium hover:bg-gold-500/15"
              >
                Apply
              </button>
            </div>

            <div className="space-y-2 text-sm pt-2 border-t border-white/10">
              <div className="flex justify-between text-champagne/70">
                <span>Subtotal</span>
                <span>฿{subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount ({discountInfo?.code})</span>
                  <span>-฿{discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold text-gold-400 pt-2 border-t border-white/10">
                <span>Total</span>
                <span>฿{total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full gold-btn text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{submitting ? 'Confirming Order...' : 'Confirm & Place Order'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
