import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  LogOut,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
} from 'lucide-react';
import type {
  Category,
  ContactInquiry,
  DashboardMetrics,
  Order,
  Product,
  SiteSettings,
} from '../types/store';
import { formatLkr } from '../lib/whatsapp';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';

type AdminTab = 'overview' | 'orders' | 'products' | 'settings';

export function AdminPage() {
  // Session token stays strictly in React memory (never persisted in localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (!res.ok) throw new Error('Unable to fetch admin dashboard data.');
      const data = await res.json();
      setMetrics(data.metrics);
      setProducts(data.products);
      setCategories(data.categories);
      setOrders(data.orders);
      setSettings(data.settings);
      setInquiries(data.inquiries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      void loadOverview();
    }
  }, [token, loadOverview]);

  if (!token) {
    return (
      <AdminAuthGate
        logoUrl='/assets/aistudio/logo-01_23ab6ee5.png'
        onAuthenticated={(newToken, email) => {
          setToken(newToken);
          setAdminEmail(email);
        }}
      />
    );
  }

  return (
    <div className="bg-[#FDF9F0] min-h-[80vh] py-8 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Admin Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#181210]/12">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-[#CF0F0F]">
              ABHEE PRODUCTS Admin Portal
            </p>
            <h1 className="font-heading text-2xl font-black text-[#181210]">
              Store Operations &amp; Catalogue
            </h1>
            <p className="text-xs text-[#6B5B53] mt-0.5">
              Signed in as {adminEmail}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#181210]/15 font-heading text-xs font-bold hover:border-[#CF0F0F] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setToken(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181210] text-white font-heading text-xs font-bold hover:bg-[#CF0F0F] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
          {(
            [
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'orders', label: `Orders & Courier (${orders.length})`, icon: ShoppingBag },
              { id: 'products', label: `Products (${products.length})`, icon: Package },
              { id: 'settings', label: 'Website Settings', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-heading text-xs font-extrabold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#CF0F0F] text-white shadow-sm'
                    : 'bg-white text-[#181210] border border-[#181210]/12 hover:border-[#CF0F0F]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div role="alert" className="p-4 rounded-xl bg-[#FEF2F2] text-[#991B1B] text-sm font-semibold">
            {error}
          </div>
        )}

        {/* Overview KPIs */}
        {activeTab === 'overview' && metrics && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Orders', value: String(metrics.totalOrders) },
                { label: 'Pending WhatsApp', value: String(metrics.pendingOrders) },
                { label: 'Confirmed Orders', value: String(metrics.confirmedOrders) },
                { label: 'In Processing / Dispatch', value: String(metrics.processingOrders) },
                { label: 'Completed / Delivered', value: String(metrics.completedOrders) },
                { label: 'Total Sales', value: formatLkr(metrics.totalSalesLkr) },
                { label: 'Total Products', value: String(metrics.totalProducts) },
                { label: 'Low-Stock Products', value: String(metrics.lowStockProducts) },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="bg-white p-5 rounded-2xl border border-[#181210]/12"
                >
                  <p className="font-heading text-xs font-bold uppercase tracking-wider text-[#6B5B53]">
                    {kpi.label}
                  </p>
                  <p className="mt-2 font-heading text-2xl sm:text-3xl font-black text-[#181210] tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#181210]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-lg font-black text-[#181210]">
                  Quick Next Actions
                </h2>
                <p className="text-xs text-[#574942] mt-1">
                  Configure your official WhatsApp number in Website Settings, replace sample product prices, and confirm incoming WhatsApp orders.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="px-4 py-2.5 rounded-xl bg-[#CF0F0F] text-white font-heading text-xs font-extrabold cursor-pointer"
                >
                  Manage Orders
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="px-4 py-2.5 rounded-xl bg-[#FFE52A] text-[#181210] font-heading text-xs font-extrabold cursor-pointer"
                >
                  Edit Products
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <AdminOrdersTab orders={orders} token={token} onRefresh={loadOverview} />
        )}

        {activeTab === 'products' && (
          <AdminProductsTab
            products={products}
            categories={categories}
            token={token}
            onRefresh={loadOverview}
          />
        )}

        {activeTab === 'settings' && settings && (
          <AdminSettingsTab
            settings={settings}
            inquiries={inquiries}
            token={token}
            onRefresh={loadOverview}
          />
        )}
      </div>
    </div>
  );
}
