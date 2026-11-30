import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, User, Phone, MapPin, Crown } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const AuthPage: React.FC = () => {
  const { login, register, notify } = useStore();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        navigate(user.role === 'admin' ? '/admin' : '/account');
      } else {
        await register({ name, email, password, phone, address });
        navigate('/account');
      }
    } catch (err: any) {
      notify(err.message || 'Authentication failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setLoading(true);
    try {
      const user = await login(demoEmail, demoPass);
      navigate(user.role === 'admin' ? '/admin' : '/account');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="luxury-card rounded-3xl p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gold-500/15 border border-gold-500/40 flex items-center justify-center mx-auto text-gold-400">
            <Crown className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-bold gold-gradient-text">
            {mode === 'login' ? 'Member Sign In' : 'Join Boba Bliss'}
          </h1>
          <p className="text-xs text-champagne/60">
            {mode === 'login'
              ? 'Access your orders, saved favorites, and VIP privileges.'
              : 'Create your luxury member account in seconds.'}
          </p>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-full bg-white/[0.04] border border-white/10">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2 rounded-full text-xs font-semibold transition ${
              mode === 'login' ? 'gold-btn' : 'text-champagne/65'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`py-2 rounded-full text-xs font-semibold transition ${
              mode === 'register' ? 'gold-btn' : 'text-champagne/65'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="relative">
              <User className="w-4 h-4 text-gold-500/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
              />
            </div>
          )}

          <div className="relative">
            <Mail className="w-4 h-4 text-gold-500/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-gold-500/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min. 6 characters)"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
            />
          </div>

          {mode === 'register' && (
            <>
              <div className="relative">
                <Phone className="w-4 h-4 text-gold-500/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone Number"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
                />
              </div>
              <div className="relative">
                <MapPin className="w-4 h-4 text-gold-500/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Delivery Address"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-champagne focus:outline-none focus:border-gold-500"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full gold-btn text-sm disabled:opacity-50"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="pt-4 border-t border-white/10 space-y-2">
            <div className="text-[11px] text-center text-champagne/45 uppercase tracking-wider">
              Quick Demo Access
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => quickLogin('customer@bobabliss.com', 'Customer123!')}
                className="py-2 px-3 rounded-xl border border-gold-500/25 text-xs text-champagne/80 hover:border-gold-400 transition"
              >
                Demo Customer
              </button>
              <button
                type="button"
                onClick={() => quickLogin('admin@bobabliss.com', 'Admin123!')}
                className="py-2 px-3 rounded-xl border border-gold-500/40 text-xs text-gold-400 hover:bg-gold-500/10 transition"
              >
                Demo Admin
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
