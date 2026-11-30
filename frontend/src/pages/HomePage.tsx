import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Crown, Award, Leaf, Heart, Copy, Check } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { ProductModal } from '../components/ProductModal';

export const HomePage: React.FC = () => {
  const { products, promotions, settings, favorites, toggleFavorite, notify } = useStore();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const bestSellers = products.filter((p) => p.is_bestseller).slice(0, 4);
  const recommended = products.filter((p) => p.is_recommended).slice(0, 4);

  const copyPromo = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    notify(`Copied promo code: ${code}`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-24 pb-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-gold-500/15 bg-gradient-to-b from-[#0A0A0A] via-[#0F0E0B] to-[#0A0A0A]">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[700px] rounded-full bg-gold-500/10 blur-[140px] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold-500/35 bg-gold-500/10 text-gold-400 text-xs tracking-[0.2em] uppercase">
              <Crown className="w-3.5 h-3.5" />
              <span>{settings.tagline || 'Milk Tea • More Happiness'}</span>
            </div>

            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.06] tracking-tight">
              <span className="gold-gradient-text">{settings.hero_title || 'Good Tea Good Mood'}</span>
            </h1>

            <p className="text-base sm:text-lg text-champagne/75 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              {settings.hero_subtitle}
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
              <Link
                to="/menu"
                className="gold-btn px-8 py-3.5 rounded-full text-sm inline-flex items-center gap-2"
              >
                <span>Order Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/menu"
                className="px-8 py-3.5 rounded-full text-sm font-medium border border-gold-500/40 text-gold-300 hover:bg-gold-500/10 transition"
              >
                View Menu
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-md mx-auto lg:mx-0">
              <div>
                <div className="font-display text-2xl font-bold text-gold-400">100%</div>
                <div className="text-[11px] text-champagne/55 uppercase tracking-wider">Single-Origin Tea</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-gold-400">24K</div>
                <div className="text-[11px] text-champagne/55 uppercase tracking-wider">Gold Signature</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-gold-400">4.9★</div>
                <div className="text-[11px] text-champagne/55 uppercase tracking-wider">Craft Rating</div>
              </div>
            </div>
          </div>

          {/* Hero Visual Inspired by Reference Callout Style */}
          <div className="lg:col-span-6 relative flex items-center justify-center">
            <div className="relative w-full max-w-md aspect-[4/5] rounded-[2rem] overflow-hidden border border-gold-500/30 shadow-gold-lg bg-black">
              <img
                src={settings.banner_url || '/images/hero-boba.jpg'}
                alt="Boba Bliss Signature"
                className="w-full h-full object-cover animate-float-slow"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />

              {/* Callout Badges */}
              <div className="hidden sm:block absolute top-8 left-5 px-3.5 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-gold-500/35">
                <div className="text-[10px] tracking-widest uppercase text-gold-400 font-semibold">TASTE / รสชาติ</div>
                <div className="text-[11px] text-champagne/80">Velvety Hokkaido Milk</div>
              </div>

              <div className="hidden sm:block absolute top-1/2 -translate-y-1/2 right-4 px-3.5 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-gold-500/35">
                <div className="text-[10px] tracking-widest uppercase text-gold-400 font-semibold">BUBBLE / ไข่มุก</div>
                <div className="text-[11px] text-champagne/80">Okinawa Brown Sugar</div>
              </div>

              <div className="hidden sm:block absolute bottom-8 left-6 px-3.5 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-gold-500/35">
                <div className="text-[10px] tracking-widest uppercase text-gold-400 font-semibold">TEA / ใบชา</div>
                <div className="text-[11px] text-champagne/80">First-Harvest Leaves</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-gold-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Curated Favorites
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-champagne mt-1">
              Best Sellers
            </h2>
          </div>
          <Link to="/menu" className="text-sm text-gold-400 hover:text-gold-300 inline-flex items-center gap-1.5">
            Explore Full Menu <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers.map((p) => {
            const isFav = favorites.includes(p.id);
            return (
              <div
                key={p.id}
                onClick={() => setSelectedProduct(p)}
                className="luxury-card rounded-3xl overflow-hidden cursor-pointer group flex flex-col"
              >
                <div className="relative h-60 bg-black overflow-hidden">
                  <img
                    src={p.image_url}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-black/75 border border-gold-500/40 text-gold-400">
                    Best Seller
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(p.id);
                    }}
                    className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md border transition ${
                      isFav ? 'bg-gold-500 text-black border-gold-400' : 'bg-black/60 text-champagne border-white/15'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-gold-400/80">{p.category}</div>
                    <h3 className="font-display text-xl font-bold text-champagne mt-0.5 line-clamp-1">{p.name}</h3>
                    <p className="text-xs text-champagne/60 mt-1.5 line-clamp-2">{p.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="text-lg font-bold text-gold-400">฿{p.price.toFixed(0)}</span>
                    <span className="text-xs text-gold-300 group-hover:translate-x-1 transition inline-flex items-center gap-1">
                      Customize <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Monthly Promotions */}
      {promotions.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-gold-500/30 bg-gradient-to-r from-[#17130B] via-[#121215] to-[#17130B] p-8 md:p-12 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs uppercase tracking-[0.25em] text-gold-400">Monthly Privileges</span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-champagne mt-1">
                  Exclusive Promotions
                </h2>
              </div>
              <Link to="/menu" className="gold-btn px-6 py-2.5 rounded-full text-xs self-start md:self-auto">
                Redeem Now
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {promotions.slice(0, 3).map((promo) => (
                <div
                  key={promo.id}
                  className="rounded-2xl bg-black/50 border border-gold-500/25 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-2xl font-display font-bold text-gold-400">
                      {promo.discount_percent}% OFF
                    </div>
                    <p className="text-sm text-champagne/80 mt-1">{promo.description}</p>
                    <p className="text-[11px] text-champagne/45 mt-1">
                      Min. order ฿{promo.min_order} • Valid until {promo.expires_at}
                    </p>
                  </div>
                  <button
                    onClick={() => copyPromo(promo.code)}
                    className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-gold-500/10 border border-dashed border-gold-500/45 text-gold-300 text-xs font-mono hover:bg-gold-500/20 transition"
                  >
                    <span>CODE: {promo.code}</span>
                    {copiedCode === promo.code ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recommended Menu */}
      {recommended.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-gold-400">Sommelier Picks</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-champagne mt-1">
              Recommended Creations
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recommended.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelectedProduct(p)}
                className="luxury-card rounded-3xl p-4 flex gap-5 items-center cursor-pointer group"
              >
                <img
                  src={p.image_url}
                  alt={p.name}
                  className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl object-cover border border-gold-500/20 shrink-0 group-hover:scale-105 transition"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <span className="text-[10px] uppercase tracking-widest text-gold-400">{p.category}</span>
                  <h3 className="font-display text-xl font-bold text-champagne truncate">{p.name}</h3>
                  <p className="text-xs text-champagne/60 line-clamp-2">{p.description}</p>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-base font-bold text-gold-400">฿{p.price.toFixed(0)}</span>
                    <span className="text-xs px-3 py-1 rounded-full border border-gold-500/35 text-gold-300 group-hover:bg-gold-500 group-hover:text-black transition">
                      Order
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Brand Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Leaf,
              title: 'Single-Origin Tea Leaves',
              desc: 'Hand-picked high-mountain oolong, ceremonial Uji matcha, and aged Assam black tea brewed fresh every 3 hours.',
            },
            {
              icon: Crown,
              title: 'Okinawa Caramelized Boba',
              desc: 'Slow-simmered for 90 minutes in authentic dark brown sugar for a warm, chewy, jewel-like center.',
            },
            {
              icon: Award,
              title: 'Bespoke Luxury Ritual',
              desc: 'Precision sweetness, crystal-clear ice, and artisanal cheese foam crafted to your exact palate.',
            },
          ].map((feat) => (
            <div key={feat.title} className="luxury-card rounded-3xl p-7 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-gold-500/15 border border-gold-500/35 flex items-center justify-center text-gold-400">
                <feat.icon className="w-5 h-5" />
              </div>
              <h3 className="font-display text-2xl font-bold text-champagne">{feat.title}</h3>
              <p className="text-sm text-champagne/65 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
  );
};
