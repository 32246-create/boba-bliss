import React, { useState } from 'react';
import { X, Plus, Minus, Heart, Sparkles, Check } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

const SWEETNESS_LEVELS = ['0%', '25%', '50%', '75%', '100%'];
const ICE_LEVELS = ['No Ice', 'Less Ice', 'Normal Ice', 'Extra Ice'];

export const ProductModal: React.FC<ProductModalProps> = ({ product, onClose }) => {
  const { toppings, addToCart, favorites, toggleFavorite } = useStore();
  const [sweetness, setSweetness] = useState('50%');
  const [iceLevel, setIceLevel] = useState('Normal Ice');
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const isFav = favorites.includes(product.id);
  const toppingsPrice = selectedToppings.reduce((sum, t) => sum + (toppings[t] || 0), 0);
  const unitTotal = product.price + toppingsPrice;
  const total = unitTotal * quantity;

  const toggleTopping = (name: string) => {
    setSelectedToppings((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleAdd = () => {
    addToCart({
      product,
      quantity,
      sweetness,
      ice_level: iceLevel,
      toppings: selectedToppings,
      toppings_price: toppingsPrice,
      unit_total: unitTotal,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl rounded-3xl bg-[#111114] border border-gold-500/30 shadow-gold-lg overflow-hidden max-h-[92vh] flex flex-col md:flex-row">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/60 border border-white/10 text-champagne hover:border-gold-500/60 transition"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Image Side */}
        <div className="md:w-5/12 bg-black relative flex items-center justify-center p-6">
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-64 md:h-full max-h-[380px] object-cover rounded-2xl border border-gold-500/20"
          />
          <button
            onClick={() => toggleFavorite(product.id)}
            className={`absolute top-8 left-8 p-2.5 rounded-full backdrop-blur-md border transition ${
              isFav
                ? 'bg-gold-500 text-black border-gold-400'
                : 'bg-black/60 text-champagne border-white/15 hover:border-gold-400'
            }`}
            aria-label="Toggle favorite"
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Customization Side */}
        <div className="md:w-7/12 p-6 md:p-7 overflow-y-auto space-y-5">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-gold-400 bg-gold-500/10 border border-gold-500/30 px-2.5 py-1 rounded-full">
              <Sparkles className="w-3 h-3" /> {product.category}
            </span>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-champagne mt-2">
              {product.name}
            </h2>
            {product.name_th && <p className="text-xs text-gold-300/70">{product.name_th}</p>}
            <p className="text-sm text-champagne/65 mt-2 leading-relaxed">{product.description}</p>
            <div className="text-xl font-bold text-gold-400 mt-2">฿{product.price.toFixed(0)}</div>
          </div>

          {/* Sweetness */}
          <div>
            <label className="block text-xs uppercase tracking-wider text-gold-300/80 mb-2">
              Sweetness Level (ความหวาน)
            </label>
            <div className="grid grid-cols-5 gap-2">
              {SWEETNESS_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSweetness(lvl)}
                  className={`py-2 rounded-xl text-xs font-medium border transition ${
                    sweetness === lvl
                      ? 'bg-gold-500 text-black border-gold-400 font-bold'
                      : 'bg-white/[0.03] border-white/10 text-champagne/75 hover:border-gold-500/40'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Ice Level */}
          <div>
            <label className="block text-xs uppercase tracking-wider text-gold-300/80 mb-2">
              Ice Level (ระดับน้ำแข็ง)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ICE_LEVELS.map((ice) => (
                <button
                  key={ice}
                  type="button"
                  onClick={() => setIceLevel(ice)}
                  className={`py-2 px-2 rounded-xl text-xs font-medium border transition ${
                    iceLevel === ice
                      ? 'bg-gold-500 text-black border-gold-400 font-bold'
                      : 'bg-white/[0.03] border-white/10 text-champagne/75 hover:border-gold-500/40'
                  }`}
                >
                  {ice}
                </button>
              ))}
            </div>
          </div>

          {/* Toppings */}
          <div>
            <label className="block text-xs uppercase tracking-wider text-gold-300/80 mb-2">
              Luxury Toppings (ท็อปปิ้ง)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(toppings).map(([name, price]) => {
                const active = selectedToppings.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleTopping(name)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs border transition ${
                      active
                        ? 'bg-gold-500/20 border-gold-400 text-gold-300'
                        : 'bg-white/[0.03] border-white/10 text-champagne/75 hover:border-gold-500/30'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {active && <Check className="w-3.5 h-3.5 text-gold-400 shrink-0" />}
                      {name}
                    </span>
                    <span className="text-gold-400 font-medium">+฿{price}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Add to Cart */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 bg-white/[0.04] border border-white/10 rounded-full px-3 py-1.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-1 text-gold-400 hover:text-gold-300"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-6 text-center font-semibold text-sm">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="p-1 text-gold-400 hover:text-gold-300"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 py-3 px-6 rounded-full gold-btn text-sm flex items-center justify-center gap-2"
            >
              <span>Add to Cart</span>
              <span>•</span>
              <span>฿{total.toFixed(0)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
