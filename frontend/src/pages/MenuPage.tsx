import React, { useMemo, useState } from 'react';
import { Search, Heart, Sparkles, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { ProductModal } from '../components/ProductModal';

const CATEGORIES = ['All', 'Signature', 'Milk Tea', 'Matcha', 'Fresh Tea'] as const;

export const MenuPage: React.FC = () => {
  const { products, favorites, toggleFavorite } = useStore();
  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const filtered = useMemo(() => {
    let list = products.filter((p) => {
      const matchCat = category === 'All' || p.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.name_th || '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, category, search, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.25em] text-gold-400">
          <Sparkles className="w-3.5 h-3.5" /> Artisanal Collection
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold gold-gradient-text">
          Our Luxury Menu
        </h1>
        <p className="text-sm text-champagne/65">
          Select your signature beverage and customize sweetness, ice, and luxury toppings.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-5 py-2.5 rounded-full text-xs font-medium transition border ${
                category === cat
                  ? 'gold-btn border-transparent'
                  : 'bg-white/[0.03] border-gold-500/20 text-champagne/75 hover:border-gold-500/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gold-500/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search drinks..."
              className="w-full sm:w-64 pl-10 pr-4 py-2.5 rounded-full bg-white/[0.04] border border-gold-500/25 text-sm text-champagne placeholder:text-champagne/35 focus:outline-none focus:border-gold-400"
            />
          </div>

          <div className="relative flex items-center">
            <SlidersHorizontal className="w-4 h-4 text-gold-500/70 absolute left-3.5 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="pl-10 pr-6 py-2.5 rounded-full bg-[#141418] border border-gold-500/25 text-sm text-champagne focus:outline-none focus:border-gold-400"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 text-champagne/50">
          No drinks matched your search. Try another keyword or category.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map((p) => {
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
                  {Boolean(p.is_bestseller) && (
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-black/75 border border-gold-500/40 text-gold-400">
                      Best Seller
                    </span>
                  )}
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
                    {p.name_th && <div className="text-[11px] text-champagne/45">{p.name_th}</div>}
                    <p className="text-xs text-champagne/60 mt-2 line-clamp-2">{p.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/10">
                    <span className="text-lg font-bold text-gold-400">฿{p.price.toFixed(0)}</span>
                    <span className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-gold-500/15 border border-gold-500/35 text-gold-300 group-hover:bg-gold-500 group-hover:text-black transition">
                      Select
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
  );
};
