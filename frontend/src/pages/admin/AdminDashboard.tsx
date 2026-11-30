import React, { useEffect, useState, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import {
  LayoutDashboard, Coffee, ShoppingCart, Boxes, Users, Tag, Settings,
  TrendingUp, DollarSign, UserCheck, AlertTriangle, ArrowLeft, Crown,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell,
} from 'recharts';
import { useStore } from '../../context/StoreContext';
import { apiFetch } from '../../lib/api';
import { AdminProducts } from './AdminProducts';
import { AdminOrders } from './AdminOrders';
import { AdminInventory } from './AdminInventory';
import { AdminCustomers, AdminPromotions, AdminSettings } from './AdminManagement';

type AdminTab = 'overview' | 'products' | 'orders' | 'inventory' | 'customers' | 'promotions' | 'settings';

interface DashboardData {
  today_sales: number;
  monthly_sales: number;
  total_orders: number;
  total_customers: number;
  low_stock_count: number;
  pending_orders_count: number;
  best_sellers: { product_name: string; total_qty: number; total_revenue: number }[];
  sales_chart: { date: string; sales: number; orders: number }[];
  category_chart: { name: string; value: number }[];
}

const PIE_COLORS = ['#D4AF37', '#F5D061', '#C68B59', '#8A6914'];

export const AdminDashboard: React.FC = () => {
  const { user, authLoading, realtimeTick } = useStore();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<DashboardData | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiFetch<DashboardData>('/api/admin/dashboard');
      setData(res);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadDashboard();
    }
  }, [user, realtimeTick, loadDashboard]);

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center text-gold-400">Verifying admin access...</div>;
  }
  if (!user || user.role !== 'admin') {
    return <Navigate to="/auth" replace />;
  }

  const menuItems: { id: AdminTab; label: string; icon: any; badge?: number }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Coffee },
    { id: 'orders', label: 'Orders', icon: ShoppingCart, badge: data?.pending_orders_count },
    { id: 'inventory', label: 'Inventory', icon: Boxes, badge: data?.low_stock_count },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'promotions', label: 'Promotions', icon: Tag },
    { id: 'settings', label: 'Website Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#070709] text-champagne flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 border-b lg:border-b-0 lg:border-r border-gold-500/20 bg-[#0B0B0E] p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gold-500/15 border border-gold-500/40 flex items-center justify-center text-gold-400">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display text-lg font-bold gold-gradient-text">Boba Bliss</div>
                <div className="text-[10px] uppercase tracking-widest text-champagne/50">Admin Studio</div>
              </div>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {menuItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm whitespace-nowrap transition ${
                    active
                      ? 'bg-gold-500/20 border border-gold-500/45 text-gold-300 font-semibold shadow-gold'
                      : 'text-champagne/70 hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <item.icon className={`w-4 h-4 ${active ? 'text-gold-400' : 'text-champagne/50'}`} />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-500 text-black">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <Link
          to="/"
          className="hidden lg:flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gold-500/25 text-xs text-gold-400 hover:bg-gold-500/10 transition mt-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Storefront
        </Link>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 overflow-y-auto space-y-8">
        <div className="flex items-center justify-between lg:hidden">
          <Link to="/" className="text-xs text-gold-400 inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Storefront
          </Link>
          <span className="text-xs text-champagne/50">Real-time Sync Active</span>
        </div>

        {tab === 'overview' && data && (
          <div className="space-y-8">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text">Executive Overview</h1>
              <p className="text-xs text-champagne/55 mt-1">Live metrics synced across storefront and kitchen</p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {[
                { label: "Today's Sales", value: `฿${data.today_sales.toLocaleString()}`, icon: DollarSign, sub: 'Live revenue today' },
                { label: 'Monthly Sales', value: `฿${data.monthly_sales.toLocaleString()}`, icon: TrendingUp, sub: 'Current month total' },
                { label: 'Total Orders', value: data.total_orders.toString(), icon: ShoppingCart, sub: `${data.pending_orders_count} active in queue` },
                { label: 'Total Customers', value: data.total_customers.toString(), icon: UserCheck, sub: `${data.low_stock_count} low-stock alerts` },
              ].map((kpi) => (
                <div key={kpi.label} className="luxury-card rounded-3xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider text-champagne/60">{kpi.label}</span>
                    <div className="w-9 h-9 rounded-xl bg-gold-500/15 border border-gold-500/35 flex items-center justify-center text-gold-400">
                      <kpi.icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="font-display text-3xl font-bold text-gold-400">{kpi.value}</div>
                  <div className="text-[11px] text-champagne/50">{kpi.sub}</div>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-8 luxury-card rounded-3xl p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold text-champagne">7-Day Sales Summary</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.sales_chart}>
                      <defs>
                        <linearGradient id="goldArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.5} />
                          <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="date" stroke="#9A8F7A" fontSize={12} />
                      <YAxis stroke="#9A8F7A" fontSize={12} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(212,175,55,0.4)', borderRadius: 12, color: '#F7E7CE' }}
                      />
                      <Area type="monotone" dataKey="sales" stroke="#D4AF37" strokeWidth={2.5} fill="url(#goldArea)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="xl:col-span-4 luxury-card rounded-3xl p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold text-champagne">Sales by Category</h2>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.category_chart}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={4}
                      >
                        {data.category_chart.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(212,175,55,0.4)', borderRadius: 12, color: '#F7E7CE' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {data.category_chart.map((c, idx) => (
                    <div key={c.name} className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                      <span className="truncate text-champagne/80">{c.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Best Sellers & Low Stock Alert */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="luxury-card rounded-3xl p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold text-champagne">Best-Selling Drinks</h2>
                <div className="space-y-3">
                  {data.best_sellers.map((b, idx) => (
                    <div key={b.product_name} className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.02] border border-white/5">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-gold-500/20 text-gold-400 text-xs font-bold flex items-center justify-center">
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="text-sm font-medium text-champagne">{b.product_name}</div>
                          <div className="text-[11px] text-champagne/50">{b.total_qty} cups sold</div>
                        </div>
                      </div>
                      <span className="font-bold text-gold-400">฿{b.total_revenue.toFixed(0)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="luxury-card rounded-3xl p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-amber-400">
                    <AlertTriangle className="w-5 h-5" />
                    <h2 className="font-display text-2xl font-bold text-champagne">Operations Snapshot</h2>
                  </div>
                  <p className="text-sm text-champagne/65">
                    You currently have <span className="text-gold-400 font-bold">{data.pending_orders_count}</span> active orders in preparation/delivery and{' '}
                    <span className="text-amber-400 font-bold">{data.low_stock_count}</span> ingredient(s) below minimum threshold.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button onClick={() => setTab('orders')} className="gold-btn px-5 py-2.5 rounded-full text-xs">
                    Manage Orders
                  </button>
                  <button
                    onClick={() => setTab('inventory')}
                    className="px-5 py-2.5 rounded-full border border-gold-500/40 text-gold-400 text-xs hover:bg-gold-500/10"
                  >
                    Check Inventory
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'products' && <AdminProducts />}
        {tab === 'orders' && <AdminOrders />}
        {tab === 'inventory' && <AdminInventory />}
        {tab === 'customers' && <AdminCustomers />}
        {tab === 'promotions' && <AdminPromotions />}
        {tab === 'settings' && <AdminSettings />}
      </main>
    </div>
  );
};
