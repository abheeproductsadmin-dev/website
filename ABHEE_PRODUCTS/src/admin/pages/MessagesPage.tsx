import { useState } from 'react';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { sanitizeWhatsAppNumber } from '../../lib/whatsapp';
import { api, errorMessage } from '../api';
import { formatDateTime } from '../format';
import { useApi } from '../hooks';
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, PageHeader, Pagination, Spinner } from '../ui';

interface Message {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export function MessagesPage() {
  const [filter, setFilter] = useState<'all' | 'unread'>('unread');
  const [page, setPage] = useState(1);
  const { data, setData, error, loading, reload } = useApi<{ messages: Message[]; total: number; page: number; pageSize: number }>(`/messages?filter=${filter}&page=${page}`);
  const [deleting, setDeleting] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const markRead = async (m: Message, isRead: boolean) => {
    setActionError(null);
    try {
      await api(`/messages/${m.id}`, { method: 'PATCH', body: { isRead } });
      setData((d) => (d ? { ...d, messages: d.messages.map((x) => (x.id === m.id ? { ...x, isRead } : x)) } : d));
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Messages" description="Sent from the contact form on your website." />
      <div className="flex gap-2 mb-4" role="tablist" aria-label="Filter messages">
        {(['unread', 'all'] as const).map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => {
              setFilter(f);
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-full font-heading text-xs font-bold cursor-pointer ${filter === f ? 'bg-abhee-ink text-white' : 'bg-white border border-abhee-line'}`}
          >
            {f === 'unread' ? 'Unread' : 'All'}
          </button>
        ))}
      </div>
      {(error || actionError) && <Alert className="mb-4">{error || actionError}</Alert>}
      <Card>
        {loading && !data ? (
          <Spinner />
        ) : !data?.messages.length ? (
          <EmptyState title={filter === 'unread' ? 'All caught up' : 'No messages yet'}>{filter === 'unread' ? 'There are no unread messages.' : 'Messages from the contact page will appear here.'}</EmptyState>
        ) : (
          <ul className="divide-y divide-abhee-line -my-2">
            {data.messages.map((m) => {
              const wa = sanitizeWhatsAppNumber(m.phone);
              return (
                <li key={m.id} className="py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-heading font-extrabold">
                        {m.name} {!m.isRead && <Badge tone="red">New</Badge>}
                      </p>
                      <p className="text-xs text-abhee-muted">{formatDateTime(m.createdAt)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {wa && (
                        <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 h-8 px-3 rounded-xl bg-[#25D366] text-white text-xs font-bold">
                          <MessageCircle className="w-4 h-4" /> WhatsApp
                        </a>
                      )}
                      <a href={`tel:${m.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 h-8 px-3 rounded-xl border border-abhee-ink/15 text-xs font-bold">
                        <Phone className="w-4 h-4" /> {m.phone}
                      </a>
                      {m.email && (
                        <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1 h-8 px-3 rounded-xl border border-abhee-ink/15 text-xs font-bold">
                          <Mail className="w-4 h-4" /> Email
                        </a>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-sm whitespace-pre-wrap">{m.message}</p>
                  <div className="flex gap-2 mt-2">
                    <Button variant="ghost" size="sm" onClick={() => void markRead(m, !m.isRead)}>
                      {m.isRead ? 'Mark unread' : 'Mark read'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleting(m)}>
                      Delete
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}
      </Card>
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this message?"
        message={`The message from ${deleting?.name ?? ''} is removed for good.`}
        confirmLabel="Delete message"
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          setBusy(true);
          try {
            await api(`/messages/${deleting.id}`, { method: 'DELETE' });
            void reload();
          } catch (err) {
            setActionError(errorMessage(err));
          } finally {
            setBusy(false);
            setDeleting(null);
          }
        }}
      />
    </>
  );
}
