import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Instagram, MessageCircle } from 'lucide-react';
import { BrandLogo } from './Logo';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { settings } = useStore();

  return (
    <footer className="border-t border-gold-500/15 bg-[#070708] text-champagne/75 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-4 md:col-span-2">
          <BrandLogo size="md" />
          <p className="text-sm text-champagne/60 max-w-md leading-relaxed">
            {settings.about_story ||
              'Elevating bubble tea into a refined luxury ritual with single-origin tea leaves, Okinawa brown sugar pearls, and 24K golden accents.'}
          </p>
        </div>

        <div>
          <h4 className="font-display text-lg text-gold-400 mb-4">Explore</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/" className="hover:text-gold-300 transition">Home</Link></li>
            <li><Link to="/menu" className="hover:text-gold-300 transition">Signature Menu</Link></li>
            <li><Link to="/track" className="hover:text-gold-300 transition">Order Tracking</Link></li>
            <li><Link to="/about" className="hover:text-gold-300 transition">About Boba Bliss</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-lg text-gold-400 mb-4">Concierge</h4>
          <ul className="space-y-2.5 text-sm text-champagne/70">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-gold-500 shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-gold-500 shrink-0" />
              <span>{settings.phone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-gold-500 shrink-0" />
              <span>{settings.email}</span>
            </li>
            <li className="flex items-center gap-4 pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-gold-400">
                <MessageCircle className="w-4 h-4" /> {settings.line_id}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-gold-400">
                <Instagram className="w-4 h-4" /> {settings.instagram}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/5 py-5 text-center text-xs text-champagne/45">
        © {new Date().getFullYear()} {settings.store_name || 'Boba Bliss'}. All rights reserved. Crafted with Luxury Black &amp; Gold.
      </div>
    </footer>
  );
};
