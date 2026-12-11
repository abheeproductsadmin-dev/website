import { useEffect, useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { api, ApiError, errorMessage } from '../api';
import { useAuth, type AdminUser } from '../auth';
import { Alert, Button, Field, TextInput } from '../ui';

export function LoginPage() {
  const { setAdmin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ hasAdmins: boolean; bootstrapConfigured: boolean } | null>(null);
  const [serverProblem, setServerProblem] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Sign in · ABHEE Admin';
    api<{ hasAdmins: boolean; bootstrapConfigured: boolean }>('/auth/status')
      .then(setStatus)
      .catch((err) => setServerProblem(errorMessage(err)));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter your email.';
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSubmitting(true);
    setError(null);
    try {
      const data = await api<{ admin: AdminUser }>('/auth/login', { method: 'POST', body: { email: email.trim(), password } });
      setAdmin(data.admin);
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      setPassword('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm bg-white rounded-3xl border-2 border-abhee-ink shadow-[6px_6px_0px_#181210] p-7">
        <div className="text-center mb-6">
          <img src="/assets/aistudio/logo-01_23ab6ee5.png" alt="ABHEE PRODUCTS" className="h-14 w-auto mx-auto mb-3" />
          <h1 className="font-heading text-2xl font-black">Admin sign in</h1>
          <p className="mt-1 text-sm text-abhee-muted">Manage orders, products and your store.</p>
        </div>

        {serverProblem && <Alert className="mb-4">{serverProblem}</Alert>}
        {status && !status.hasAdmins && (
          <Alert tone={status.bootstrapConfigured ? 'info' : 'warning'} className="mb-4">
            {status.bootstrapConfigured
              ? 'First sign-in: use the ADMIN_EMAIL and ADMIN_PASSWORD you set on the server. You will then choose your own password.'
              : 'No admin account exists yet. Set ADMIN_EMAIL and ADMIN_PASSWORD in your hosting environment variables, redeploy, then sign in here.'}
          </Alert>
        )}

        <form onSubmit={submit} noValidate className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <Field label="Email" htmlFor="login-email" error={errors.email}>
            <TextInput
              id="login-email"
              type="email"
              autoComplete="username"
              autoFocus
              value={email}
              invalid={Boolean(errors.email)}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((x) => ({ ...x, email: '' }));
              }}
            />
          </Field>
          <Field label="Password" htmlFor="login-password" error={errors.password}>
            <TextInput
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              invalid={Boolean(errors.password)}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((x) => ({ ...x, password: '' }));
              }}
            />
          </Field>
          <Button type="submit" className="w-full" loading={submitting} icon={<Lock className="w-4 h-4" />}>
            Sign in
          </Button>
        </form>
        <p className="mt-5 text-center text-xs text-abhee-muted">Forgot your password? Ask the store owner to reset it from the Team page.</p>
      </div>
    </div>
  );
}
