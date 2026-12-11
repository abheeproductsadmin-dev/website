import { useState } from 'react';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth';
import { formatDateTime } from '../format';
import { useApi, useFlash } from '../hooks';
import { Alert, Badge, Button, Card, Field, PageHeader, TextInput } from '../ui';
import { PasswordForm } from './PasswordForm';

interface Session {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastSeenAt: string;
  current: boolean;
}

function deviceName(ua: string): string {
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Device';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return `${browser} on ${os}`;
}

export function AccountPage() {
  const { admin, refresh } = useAuth();
  const [name, setName] = useState(admin?.name ?? '');
  const [flash, setFlash] = useFlash();
  const [error, setError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const sessions = useApi<{ sessions: Session[] }>('/auth/sessions');

  const saveName = async () => {
    setSavingName(true);
    setError(null);
    try {
      await api('/auth/profile', { method: 'PATCH', body: { name } });
      await refresh();
      setFlash('Name saved.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSavingName(false);
    }
  };

  return (
    <>
      <PageHeader title="My account" description={`${admin?.email} · ${admin?.role === 'owner' ? 'Owner' : 'Staff'}`} />
      <div className="space-y-4 mb-6">
        {flash && <Alert tone="success">{flash}</Alert>}
        {error && <Alert>{error}</Alert>}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card title="Your name">
            <Field label="Shown in order history" htmlFor="acc-name">
              <TextInput id="acc-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Button className="mt-3" variant="secondary" loading={savingName} disabled={!name.trim() || name === admin?.name} onClick={() => void saveName()}>
              Save name
            </Button>
          </Card>
          <Card title="Change password">
            <PasswordForm onDone={() => { setFlash('Password changed. Other devices were signed out.'); void sessions.reload(); }} />
          </Card>
        </div>
        <Card
          title="Signed-in devices"
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                try {
                  await api('/auth/sessions/revoke-others', { method: 'POST' });
                  setFlash('Signed out of all other devices.');
                  void sessions.reload();
                } catch (err) {
                  setError(errorMessage(err));
                }
              }}
            >
              Sign out others
            </Button>
          }
        >
          {sessions.error && <Alert>{sessions.error}</Alert>}
          <ul className="divide-y divide-abhee-line -my-2">
            {sessions.data?.sessions.map((s) => (
              <li key={s.id} className="py-3 text-sm">
                <p className="font-semibold">
                  {deviceName(s.userAgent)} {s.current && <Badge tone="green">This device</Badge>}
                </p>
                <p className="text-xs text-abhee-muted">
                  Last active {formatDateTime(s.lastSeenAt)} · signed in {formatDateTime(s.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
