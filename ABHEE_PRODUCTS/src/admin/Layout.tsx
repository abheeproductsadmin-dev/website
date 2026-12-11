import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ExternalLink, FolderTree, LayoutDashboard, LogOut, Mail, Menu, Package, Settings, ShoppingBag, UserCircle, Users, X } from 'lucide-react';
import { useAuth } from './auth';

const LOGO = '/assets/aistudio/logo-01_23ab6ee5.png';

export function AdminLayout({ children }: { children: ReactNode }) {
  const { admin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  const links = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/orders', label: 'Orders', icon: ShoppingBag },
    { to: '/products', label: 'Products', icon: Package },
    { to: '/categories', label: 'Categories', icon: FolderTree },
    { to: '/messages', label: 'Messages', icon: Mail },
    ...(admin?.role === 'owner'
      ? [
          { to: '/settings', label: 'Store settings', icon: Settings },
          { to: '/team', label: 'Team', icon: Users },
        ]
      : []),
    { to: '/account', label: 'My account', icon: UserCircle },
  ];

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 font-heading text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-abhee-red ${
              isActive ? 'bg-abhee-red text-white' : 'text-abhee-ink hover:bg-abhee-cream'
            }`
          }
        >
          <Icon className="w-4 h-4" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t border-abhee-line pt-4 mt-4 space-y-1">
      <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-abhee-muted hover:bg-abhee-cream">
        <ExternalLink className="w-4 h-4" aria-hidden="true" /> View store
      </a>
      <button type="button" onClick={() => void logout()} className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-abhee-muted hover:bg-abhee-cream cursor-pointer">
        <LogOut className="w-4 h-4" aria-hidden="true" /> Sign out
      </button>
      <p className="px-3 pt-2 text-xs text-abhee-muted truncate" title={admin?.email}>
        {admin?.name || admin?.email} · {admin?.role === 'owner' ? 'Owner' : 'Staff'}
      </p>
    </div>
  );

  return (
    <div className="lg:flex min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      {/* Mobile top bar */}
      <div className="print:hidden lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white border-b border-abhee-line px-4 h-14">
        <img src={LOGO} alt="ABHEE PRODUCTS" className="h-8 w-auto" />
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="p-2 rounded-lg hover:bg-abhee-cream cursor-pointer">
          <Menu className="w-5 h-5" />
        </button>
      </div>
      {open && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-abhee-ink/40" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-white p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <img src={LOGO} alt="ABHEE PRODUCTS" className="h-9 w-auto" />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="p-2 rounded-lg hover:bg-abhee-cream cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      )}
      {/* Desktop sidebar */}
      <aside className="print:hidden hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-abhee-line p-4 sticky top-0 h-screen overflow-y-auto">
        <div className="px-2 mb-6">
          <img src={LOGO} alt="ABHEE PRODUCTS" className="h-10 w-auto" />
          <p className="mt-2 font-heading text-[11px] font-bold uppercase tracking-[0.14em] text-abhee-red">Admin panel</p>
        </div>
        <div className="flex-1">{nav}</div>
        {footer}
      </aside>
      <main id="main" className="flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8 max-w-7xl">
        {children}
      </main>
    </div>
  );
}
