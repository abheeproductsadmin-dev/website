import { useState, type FormEvent } from 'react';
import { Copy, UserPlus } from 'lucide-react';
import { api, ApiError, errorMessage } from '../api';
import { useAuth } from '../auth';
import { formatDateTime } from '../format';
import { useApi, useFlash } from '../hooks';
import { Alert, Badge, Button, Card, ConfirmDialog, Dialog, Field, PageHeader, Select, Spinner, TextInput } from '../ui';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'staff';
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
}

export function TeamPage() {
  const { admin } = useAuth();
  const { data, error, loading, reload } = useApi<{ users: User[] }>('/users');
  const [adding, setAdding] = useState(false);
  const [temp, setTemp] = useState<{ email: string; password: string } | null>(null);
  const [confirm, setConfirm] = useState<{ user: User; action: 'reset' | 'delete' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const [actionError, setActionError] = useState<string | null>(null);

  const patch = async (u: User, body: Partial<User>) => {
    setActionError(null);
    try {
      await api(`/users/${u.id}`, { method: 'PATCH', body });
      void reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const doConfirm = async () => {
    if (!confirm) return;
    setBusy(true);
    setActionError(null);
    try {
      if (confirm.action === 'reset') {
        const r = await api<{ tempPassword: string }>(`/users/${confirm.user.id}/reset-password`, { method: 'POST' });
        setTemp({ email: confirm.user.email, password: r.tempPassword });
      } else {
        await api(`/users/${confirm.user.id}`, { method: 'DELETE' });
        setFlash(`Removed ${confirm.user.email}.`);
      }
      void reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Team"
        description="People who can sign in to this admin panel. Staff can manage orders and products; only owners can change store settings and the team."
        actions={
          <Button icon={<UserPlus className="w-4 h-4" />} onClick={() => setAdding(true)}>
            Add person
          </Button>
        }
      />
      {flash && <Alert tone="success" className="mb-4">{flash}</Alert>}
      {(error || actionError) && <Alert className="mb-4">{error || actionError}</Alert>}
      <Card>
        {loading && !data ? (
          <Spinner />
        ) : (
          <ul className="divide-y divide-abhee-line -my-2">
            {data?.users.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="flex-1 min-w-0">
                  <p className="font-heading font-extrabold truncate">
                    {u.name || u.email} {u.id === admin?.id && <Badge tone="blue">You</Badge>} {!u.isActive && <Badge tone="gray">Switched off</Badge>}
                    {u.mustChangePassword && u.isActive && <Badge tone="amber">Has temporary password</Badge>}
                  </p>
                  <p className="text-xs text-abhee-muted truncate">
                    {u.email} · last sign-in {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'never'}
                  </p>
                </div>
                <label className="sr-only" htmlFor={`role-${u.id}`}>
                  Role for {u.email}
                </label>
                <Select id={`role-${u.id}`} value={u.role} disabled={u.id === admin?.id} onChange={(e) => void patch(u, { role: e.target.value as User['role'] })} className="!w-32 !py-1.5">
                  <option value="staff">Staff</option>
                  <option value="owner">Owner</option>
                </Select>
                {u.id !== admin?.id && (
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => void patch(u, { isActive: !u.isActive })}>
                      {u.isActive ? 'Switch off' : 'Switch on'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirm({ user: u, action: 'reset' })}>
                      Reset password
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirm({ user: u, action: 'delete' })}>
                      Remove
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {adding && (
        <AddUserDialog
          onClose={() => setAdding(false)}
          onAdded={(email, password) => {
            setAdding(false);
            setTemp({ email, password });
            void reload();
          }}
        />
      )}
      {temp && <TempPasswordDialog email={temp.email} password={temp.password} onClose={() => setTemp(null)} />}
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.action === 'reset' ? `Reset password for ${confirm.user.email}?` : `Remove ${confirm?.user.email ?? ''}?`}
        message={
          confirm?.action === 'reset'
            ? 'They are signed out everywhere and get a temporary password, which you will see next.'
            : 'They can no longer sign in. Their name stays in past order history.'
        }
        confirmLabel={confirm?.action === 'reset' ? 'Reset password' : 'Remove person'}
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void doConfirm()}
      />
    </>
  );
}

function AddUserDialog({ onClose, onAdded }: { onClose: () => void; onAdded: (email: string, password: string) => void }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'staff' | 'owner'>('staff');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const r = await api<{ tempPassword: string }>('/users', { method: 'POST', body: { email, name, role } });
      onAdded(email.trim().toLowerCase(), r.tempPassword);
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError) setErrors(err.fieldErrors);
    } finally {
      setSaving(false);
    }
  };
  return (
    <Dialog
      open
      title="Add a person"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button loading={saving} onClick={() => void submit()}>
            Add person
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-3">
        {error && <Alert>{error}</Alert>}
        <Field label="Email" htmlFor="u-email" error={errors.email} required>
          <TextInput id="u-email" type="email" value={email} invalid={Boolean(errors.email)} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Name" htmlFor="u-name" error={errors.name} required>
          <TextInput id="u-name" value={name} invalid={Boolean(errors.name)} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Role" htmlFor="u-role">
          <Select id="u-role" value={role} onChange={(e) => setRole(e.target.value as 'staff' | 'owner')}>
            <option value="staff">Staff – orders, products, messages</option>
            <option value="owner">Owner – everything</option>
          </Select>
        </Field>
      </form>
    </Dialog>
  );
}

function TempPasswordDialog({ email, password, onClose }: { email: string; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Dialog open title="Temporary password" onClose={onClose} footer={<Button onClick={onClose}>Done</Button>}>
      <p>
        Give this to <strong>{email}</strong> privately. They will choose their own password when they first sign in. It is shown only once.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <code className="flex-1 rounded-xl bg-abhee-cream px-3 py-2 font-mono text-base tracking-wider select-all">{password}</code>
        <Button
          variant="secondary"
          size="sm"
          icon={<Copy className="w-4 h-4" />}
          onClick={async () => {
            await navigator.clipboard.writeText(password).catch(() => undefined);
            setCopied(true);
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
    </Dialog>
  );
}
