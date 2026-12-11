import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { AdminLayout } from './Layout';
import { Spinner } from './ui';
import { LoginPage } from './pages/LoginPage';
import { ForcePasswordPage } from './pages/ForcePasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductEditorPage } from './pages/ProductEditorPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { MessagesPage } from './pages/MessagesPage';
import { SettingsPage } from './pages/SettingsPage';
import { AccountPage } from './pages/AccountPage';
import { TeamPage } from './pages/TeamPage';

function Gate() {
  const { admin, checking } = useAuth();
  if (checking) return <Spinner label="Checking your session…" />;
  if (!admin) return <LoginPage />;
  if (admin.mustChangePassword) return <ForcePasswordPage />;
  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/new" element={<ProductEditorPage />} />
        <Route path="/products/:id" element={<ProductEditorPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/settings" element={admin.role === 'owner' ? <SettingsPage /> : <Navigate to="/" replace />} />
        <Route path="/team" element={admin.role === 'owner' ? <TeamPage /> : <Navigate to="/" replace />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AdminLayout>
  );
}

export default function AdminApp() {
  return (
    <BrowserRouter basename="/control-panel">
      <AuthProvider>
        <div className="min-h-screen bg-abhee-cream text-abhee-ink font-[family-name:var(--font-body)]">
          <Gate />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
