import { useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage } from '../api';
import { Alert, Button, Field, TextInput } from '../ui';

/** Change-password form used on first sign-in and on the account page. */
export function PasswordForm({ onDone, submitLabel = 'Change password' }: { onDone: () => void; submitLabel?: string }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!current) errs.currentPassword = 'Enter your current password.';
    if (next.length < 10) errs.newPassword = 'Use at least 10 characters, with letters and numbers.';
    if (next !== confirm) errs.confirm = 'The two passwords do not match.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setError(null);
    try {
      await api('/auth/change-password', { method: 'POST', body: { currentPassword: current, newPassword: next } });
      setCurrent('');
      setNext('');
      setConfirm('');
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError) setErrors(err.fieldErrors);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <Field label="Current password" htmlFor="pw-current" error={errors.currentPassword}>
        <TextInput id="pw-current" type="password" autoComplete="current-password" value={current} invalid={Boolean(errors.currentPassword)} onChange={(e) => setCurrent(e.target.value)} />
      </Field>
      <Field label="New password" htmlFor="pw-new" error={errors.newPassword} hint="At least 10 characters, with letters and numbers.">
        <TextInput id="pw-new" type="password" autoComplete="new-password" value={next} invalid={Boolean(errors.newPassword)} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <Field label="Repeat new password" htmlFor="pw-confirm" error={errors.confirm}>
        <TextInput id="pw-confirm" type="password" autoComplete="new-password" value={confirm} invalid={Boolean(errors.confirm)} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      <Button type="submit" loading={saving}>
        {submitLabel}
      </Button>
    </form>
  );
}
