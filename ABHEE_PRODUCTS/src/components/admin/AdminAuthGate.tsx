import { useEffect, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';

interface AdminAuthGateProps {
  logoUrl: string;
  onAuthenticated: (token: string, email: string) => void;
}

export function AdminAuthGate({ logoUrl, onAuthenticated }: AdminAuthGateProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [supabaseEnabled, setSupabaseEnabled] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((data) => {
        setSupabaseEnabled(Boolean(data.supabaseEnabled));
        setNeedsSetup(Boolean(data.needsFirstRunSetup));
      })
      .catch(() => setError('Unable to check admin authentication status.'))
      .finally(() => setStatusLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (needsSetup) {
      if (password.length < 8) {
        setError('Please choose an admin password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch('/api/admin/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Setup failed.');
        onAuthenticated(data.token, data.adminEmail || 'Admin Owner');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to complete admin setup.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid credentials.');
      onAuthenticated(data.token, data.adminEmail || email || 'Store Admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-[#FDF9F0] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border-2 border-[#181210] shadow-[6px_6px_0px_#181210] p-7 sm:p-9">
        <div className="flex flex-col items-center text-center mb-6">
          <img src={logoUrl} alt="ABHEE PRODUCTS" className="h-14 w-auto object-contain mb-3" />
          <div className="inline-flex items-center gap-1.5 text-xs font-heading font-bold uppercase tracking-widest text-[#CF0F0F]">
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Dashboard</span>
          </div>
          <h1 className="mt-1 font-heading text-2xl font-black text-[#181210]">
            {statusLoading
              ? 'Loading...'
              : needsSetup
                ? 'Set Up Store Admin Access'
                : 'Sign In to Manage Store'}
          </h1>
          <p className="mt-1.5 text-xs text-[#574942] leading-relaxed">
            {needsSetup
              ? 'Create your owner password to unlock product, order, WhatsApp, and courier management.'
              : supabaseEnabled
                ? 'Sign in with your Supabase admin email and password.'
                : 'Enter your admin password to manage ABHEE PRODUCTS orders and spices.'}
          </p>
        </div>

        {!statusLoading && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="p-3 rounded-xl bg-[#FEF2F2] text-[#991B1B] text-xs font-semibold">
                {error}
              </div>
            )}

            {supabaseEnabled && !needsSetup && (
              <div>
                <label htmlFor="admin-email" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@abheeproducts.lk"
                  className="w-full px-4 py-3 rounded-xl border border-[#181210]/18 text-sm focus:outline-none focus:border-[#CF0F0F]"
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-password" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                {needsSetup ? 'Choose Admin Password (min 8 chars)' : 'Admin Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={needsSetup ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#181210]/18 text-sm focus:outline-none focus:border-[#CF0F0F]"
              />
            </div>

            {needsSetup && (
              <div>
                <label htmlFor="admin-confirm-password" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="admin-confirm-password"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-[#181210]/18 text-sm focus:outline-none focus:border-[#CF0F0F]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-[#CF0F0F] text-white font-heading text-sm font-extrabold abhee-btn-shadow flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Verifying...'
                  : needsSetup
                    ? 'Claim Admin Access'
                    : 'Sign In'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
