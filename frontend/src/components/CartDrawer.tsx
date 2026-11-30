import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, Tag, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

export const CartDrawer: React.FC = () => {
  const { cart, isCartOpen, setIsCartOpen, updateCartQty, removeFromCart, notify } = useStore();
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount_percent: number; discount_amount: number } | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.unit_total * item.quantity, 0);
  const discountAmount = appliedPromo ? Math.round(subtotal * (appliedPromo.discount_percent / 100) * 100) / 100 : 0;
  const total = Math.max(0, subtotal - discountAmount);

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    try {
      const res = await apiFetch<{ code: string; discount_percent: number; discount_amount: number }>('/api/promotions/validate', {
        method: 'POST',
        body: JSON.stringify({ code: promoInput.trim(), subtotal }),
      });
      setAppliedPromo(res);
      notify(`Promo ${res.code} applied (-${res.discount_percent}%)`);
    } catch (e: any) {
      setAppliedPromo(null);
      notify(e.message || 'Invalid promo code', 'error');
    } finally {
      setPromoLoading(false);
    }
  };

  const handleCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout', { state: { promoCode: appliedPromo?.code || '' } });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#0E0E11] border-l border-gold-500/25 h-full flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-gold-400" />
            <h3 className="font-display text-2xl font-bold text-champagne">Your Bag</h3>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="p-2 rounded-full hover:bg-white/5 text-champagne/70"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-3 text-champagne/50">
              <ShoppingBag className="w-12 h-12 text-gold-500/30" />
              <p className="text-sm">Your luxury tea bag is empty.</p>
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/menu');
                }}
                className="px-5 py-2 rounded-full border border-gold-500/40 text-gold-400 text-xs hover:bg-gold-500/10 transition"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.cartId} className="luxury-card rounded-2xl p-3.5 flex gap-3.5">
                <img
                  src={item.product.image_url}
                  alt={item.product.name}
                  className="w-20 h-20 rounded-xl object-cover border border-gold-500/20 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-medium text-sm text-champagne truncate">{item.product.name}</h4>
                    <button
                      onClick={() => removeFromCart(item.cartId)}
                      className="text-champagne/40 hover:text-red-400 transition"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[11px] text-champagne/55 mt-0.5">
                    Sweet {item.sweetness} • {item.ice_level}
                  </p>
                  {item.toppings.length > 0 && (
                    <p className="text-[11px] text-gold-400/80 mt-0.5 truncate">
                      + {item.toppings.join(', ')}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2 bg-white/[0.04] rounded-full px-2.5 py-1 border border-white/10">
                      <button onClick={() => updateCartQty(item.cartId, -1)} className="text-gold-400">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-semibold w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateCartQty(item.cartId, 1)} className="text-gold-400">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-gold-400">
                      ฿{(item.unit_total * item.quantity).toFixed(0)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-white/10 bg-[#0A0A0C] space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-gold-500/70 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (e.g. BLISS20)"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-champagne placeholder:text-champagne/35 focus:outline-none focus:border-gold-500/60"
                />
              </div>
              <button
                onClick={handleApplyPromo}
                disabled={promoLoading}
                className="px-4 py-2.5 rounded-xl border border-gold-500/40 text-gold-400 text-xs font-medium hover:bg-gold-500/15 transition"
              >
                {promoLoading ? '...' : 'Apply'}
              </button>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-champagne/65">
                <span>Subtotal</span>
                <span>฿{subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-400 text-xs">
                  <span>Discount ({appliedPromo?.code})</span>
                  <span>-฿{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-gold-400 pt-2 border-t border-white/10">
                <span>Total</span>
                <span>฿{total.toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              className="w-full py-3.5 rounded-full gold-btn text-sm flex items-center justify-center gap-2"
            >
              <span>Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
