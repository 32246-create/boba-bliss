import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, getToken, setToken } from '../lib/api';
import { CartItem, Product, Promotion, StoreSettings, User } from '../types';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  products: Product[];
  toppings: Record<string, number>;
  promotions: Promotion[];
  settings: StoreSettings;
  favorites: number[];
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; password: string; phone?: string; address?: string }) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  refreshProducts: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  refreshPromotions: () => Promise<void>;
  toggleFavorite: (productId: number) => Promise<void>;
  addToCart: (item: Omit<CartItem, 'cartId'>) => void;
  updateCartQty: (cartId: string, delta: number) => void;
  removeFromCart: (cartId: string) => void;
  clearCart: () => void;
  realtimeTick: number;
}

const DEFAULT_SETTINGS: StoreSettings = {
  store_name: 'Boba Bliss',
  tagline: 'Milk Tea • More Happiness',
  hero_title: 'Good Tea Good Mood',
  hero_subtitle: 'Handcrafted luxury bubble tea brewed from single-origin leaves, slow-simmered Okinawa pearls, and velvety golden cream.',
  logo_url: '',
  banner_url: '/images/hero-boba.jpg',
  phone: '02-888-9999',
  email: 'concierge@bobabliss.com',
  address: 'G Floor, Siam Paragon Luxury Wing, Bangkok 10330',
  line_id: '@BobaBlissOfficial',
  instagram: '@bobabliss.th',
  facebook: 'Boba Bliss Thailand',
  about_story: '',
};

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [toppings, setToppings] = useState<Record<string, number>>({});
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('boba_bliss_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [realtimeTick, setRealtimeTick] = useState(0);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  useEffect(() => {
    localStorage.setItem('boba_bliss_cart', JSON.stringify(cart));
  }, [cart]);

  const refreshProducts = useCallback(async () => {
    try {
      const data = await apiFetch<{ products: Product[]; toppings: Record<string, number> }>('/api/products');
      setProducts(data.products);
      setToppings(data.toppings);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiFetch<{ settings: StoreSettings }>('/api/settings');
      setSettings((prev) => ({ ...prev, ...data.settings }));
    } catch (e) {
      console.error(e);
    }
  }, []);

  const refreshPromotions = useCallback(async () => {
    try {
      const data = await apiFetch<{ promotions: Promotion[] }>('/api/promotions/public');
      setPromotions(data.promotions);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const refreshFavorites = useCallback(async () => {
    if (!getToken()) {
      setFavorites([]);
      return;
    }
    try {
      const data = await apiFetch<{ favorites: Product[] }>('/api/favorites');
      setFavorites(data.favorites.map((p) => p.id));
    } catch {
      setFavorites([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: User }>('/api/auth/me');
      setUser(data.user);
      await refreshFavorites();
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [refreshFavorites]);

  useEffect(() => {
    refreshUser();
    refreshProducts();
    refreshSettings();
    refreshPromotions();
  }, [refreshUser, refreshProducts, refreshSettings, refreshPromotions]);

  // Real-time SSE sync between Storefront & Admin Dashboard
  useEffect(() => {
    const es = new EventSource('/api/events');
    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type === 'products_updated') {
          refreshProducts();
        } else if (parsed.type === 'settings_updated') {
          refreshSettings();
        } else if (parsed.type === 'promotions_updated') {
          refreshPromotions();
        }
        if (parsed.type !== 'connected') {
          setRealtimeTick((t) => t + 1);
        }
      } catch {
        // ignore keepalive/invalid
      }
    };
    return () => es.close();
  }, [refreshProducts, refreshSettings, refreshPromotions]);

  const login = async (email: string, password: string) => {
    const data = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    setUser(data.user);
    await refreshFavorites();
    notify(`Welcome back, ${data.user.name}`);
    return data.user;
  };

  const register = async (payload: { name: string; email: string; password: string; phone?: string; address?: string }) => {
    const data = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setToken(data.token);
    setUser(data.user);
    setFavorites([]);
    notify('Account created! Welcome to Boba Bliss');
    return data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setFavorites([]);
    notify('Signed out successfully', 'info');
  };

  const toggleFavorite = async (productId: number) => {
    if (!user) {
      notify('Please sign in to save favorite drinks', 'info');
      return;
    }
    const res = await apiFetch<{ favorited: boolean }>(`/api/favorites/${productId}`, { method: 'POST' });
    setFavorites((prev) => (res.favorited ? [...prev, productId] : prev.filter((id) => id !== productId)));
    notify(res.favorited ? 'Added to your favorites' : 'Removed from favorites', 'info');
  };

  const addToCart = (item: Omit<CartItem, 'cartId'>) => {
    const key = `${item.product.id}-${item.sweetness}-${item.ice_level}-${[...item.toppings].sort().join(',')}`;
    setCart((prev) => {
      const existing = prev.find((c) => c.cartId === key);
      if (existing) {
        return prev.map((c) => (c.cartId === key ? { ...c, quantity: c.quantity + item.quantity } : c));
      }
      return [...prev, { ...item, cartId: key }];
    });
    notify(`Added ${item.product.name} to bag`);
    setIsCartOpen(true);
  };

  const updateCartQty = (cartId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartId === cartId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const removeFromCart = (cartId: string) => {
    setCart((prev) => prev.filter((c) => c.cartId !== cartId));
  };

  const clearCart = () => setCart([]);

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        products,
        toppings,
        promotions,
        settings,
        favorites,
        cart,
        isCartOpen,
        setIsCartOpen,
        toasts,
        notify,
        login,
        register,
        logout,
        refreshUser,
        refreshProducts,
        refreshSettings,
        refreshPromotions,
        toggleFavorite,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        realtimeTick,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
