import React from 'react';
import { Link } from 'react-router-dom';
import { Crown, Leaf, Sparkles, Compass, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const AboutPage: React.FC = () => {
  const { settings } = useStore();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-20">
      {/* Intro */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-gold-400">
            <Crown className="w-4 h-4" /> Our Heritage
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold gold-gradient-text leading-tight">
            The Art of Luxury Bubble Tea
          </h1>
          <p className="text-champagne/75 leading-relaxed">
            {settings.about_story ||
              'Founded in Bangkok with a devotion to artisanal tea craftsmanship, Boba Bliss elevates everyday bubble tea into a refined luxury ritual.'}
          </p>
          <p className="text-champagne/65 text-sm leading-relaxed">
            Every cup begins with single-estate leaves harvested at peak aroma, paired with slow-simmered Okinawa dark brown sugar pearls and velvety Hokkaido dairy. We believe a cup of milk tea should feel like a quiet celebration — <span className="text-gold-400 italic">Good Tea, Good Mood</span>.
          </p>
          <Link to="/menu" className="gold-btn inline-flex items-center gap-2 px-7 py-3 rounded-full text-sm">
            Explore Our Craft <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="rounded-3xl overflow-hidden border border-gold-500/30 shadow-gold-lg bg-black aspect-[4/3]">
          <img src="/images/signature.jpg" alt="Boba Bliss Craftsmanship" className="w-full h-full object-cover" />
        </div>
      </section>

      {/* Concept & Ingredients */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="luxury-card rounded-3xl p-7 space-y-3">
          <Leaf className="w-7 h-7 text-gold-400" />
          <h3 className="font-display text-2xl font-bold text-champagne">Concept &amp; Origin</h3>
          <p className="text-sm text-champagne/65 leading-relaxed">
            Inspired by Taiwanese tea houses and Parisian patisserie precision, Boba Bliss bridges heritage brewing with modern black-and-gold sophistication.
          </p>
        </div>
        <div className="luxury-card rounded-3xl p-7 space-y-3">
          <Sparkles className="w-7 h-7 text-gold-400" />
          <h3 className="font-display text-2xl font-bold text-champagne">Finest Ingredients</h3>
          <p className="text-sm text-champagne/65 leading-relaxed">
            First-harvest Uji matcha, roasted Dong Ding oolong, aged Assam leaves, Okinawa kokuto brown sugar, and 24K edible gold leaf.
          </p>
        </div>
        <div className="luxury-card rounded-3xl p-7 space-y-3">
          <Compass className="w-7 h-7 text-gold-400" />
          <h3 className="font-display text-2xl font-bold text-champagne">Business Vision</h3>
          <p className="text-sm text-champagne/65 leading-relaxed">
            To become Southeast Asia’s premier luxury tea maison — delivering consistent artistry, sustainable sourcing, and unforgettable hospitality.
          </p>
        </div>
      </section>
    </div>
  );
};
