import { useEffect } from 'react';
import { useAuth } from '../auth';
import { Alert } from '../ui';
import { PasswordForm } from './PasswordForm';

export function ForcePasswordPage() {
  const { admin, refresh, logout } = useAuth();
  useEffect(() => {
    document.title = 'Choose a new password · ABHEE Admin';
  }, []);
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm bg-white rounded-3xl border-2 border-abhee-ink shadow-[6px_6px_0px_#181210] p-7">
        <h1 className="font-heading text-2xl font-black">Choose your own password</h1>
        <p className="mt-1 mb-4 text-sm text-abhee-muted">Signed in as {admin?.email}. You were given a temporary password, so set a private one before continuing.</p>
        <Alert tone="info" className="mb-4">
          Your current password is the temporary one you just used.
        </Alert>
        <PasswordForm submitLabel="Save and continue" onDone={() => void refresh()} />
        <button type="button" onClick={() => void logout()} className="mt-4 text-xs font-semibold text-abhee-muted underline cursor-pointer">
          Sign out
        </button>
      </div>
    </div>
  );
}
