import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { Category } from '../../types/store';
import { SafeImage } from '../../components/ui/SafeImage';
import { api, ApiError, errorMessage } from '../api';
import { slugify } from '../format';
import { useApi, useFlash } from '../hooks';
import { Alert, Badge, Button, Card, ConfirmDialog, Dialog, EmptyState, Field, PageHeader, Spinner, TextArea, TextInput, Toggle } from '../ui';

type Row = Category & { productCount: number };
type Draft = Omit<Category, 'id'> & { id?: string };

const blank = (sortOrder: number): Draft => ({
  name: '', sinhalaName: '', slug: '', description: '', imageUrl: '', accentColor: '#CF0F0F', tintBg: '#FEF3C7', sortOrder, isActive: true,
});

export function CategoriesPage() {
  const { data, error, loading, reload } = useApi<{ categories: Row[] }>('/categories');
  const [editing, setEditing] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const [pageError, setPageError] = useState<string | null>(null);

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/categories/${deleting.id}`, { method: 'DELETE' });
      setFlash(`Deleted ${deleting.name}.`);
      void reload();
    } catch (err) {
      setPageError(errorMessage(err));
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Categories"
        description="Groups shown in the shop menu and on the home page. Lower order numbers come first."
        actions={
          <Button icon={<Plus className="w-4 h-4" />} onClick={() => setEditing(blank((data?.categories.length ?? 0) + 1))}>
            Add category
          </Button>
        }
      />
      {flash && <Alert tone="success" className="mb-4">{flash}</Alert>}
      {(error || pageError) && <Alert className="mb-4">{error || pageError}</Alert>}
      <Card>
        {loading && !data ? (
          <Spinner />
        ) : !data?.categories.length ? (
          <EmptyState title="No categories yet">Add one before adding products.</EmptyState>
        ) : (
          <ul className="divide-y divide-abhee-line -my-2">
            {data.categories.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-4 py-3">
                <SafeImage src={c.imageUrl} alt="" className="w-12 h-12 rounded-xl object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="font-heading font-extrabold">
                    {c.name} <span className="font-sinhala font-semibold text-abhee-muted">{c.sinhalaName}</span>
                  </p>
                  <p className="text-xs text-abhee-muted">
                    Order {c.sortOrder} · {c.productCount} product(s) · /category/{c.slug}
                  </p>
                </div>
                {c.isActive ? <Badge tone="green">Shown</Badge> : <Badge tone="gray">Hidden</Badge>}
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setEditing({ ...c })}>
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleting(c)} disabled={c.productCount > 0} title={c.productCount > 0 ? 'Move its products first' : undefined}>
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {editing && (
        <CategoryDialog
          draft={editing}
          onClose={() => setEditing(null)}
          onSaved={(name) => {
            setEditing(null);
            setFlash(`Saved ${name}.`);
            void reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name ?? ''}?`}
        message="The category is removed from the shop menu."
        confirmLabel="Delete category"
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void remove()}
      />
    </>
  );
}

function CategoryDialog({ draft: initial, onClose, onSaved }: { draft: Draft; onClose: () => void; onSaved: (name: string) => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (d.name.trim().length < 2) {
      setErrors({ name: 'Enter a name.' });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const body = { ...d, slug: d.slug || slugify(d.name), id: undefined };
      await api(d.id ? `/categories/${d.id}` : '/categories', { method: d.id ? 'PUT' : 'POST', body });
      onSaved(d.name);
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
      title={d.id ? 'Edit category' : 'New category'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button loading={saving} onClick={() => void submit()}>
            Save category
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
        {error && <Alert>{error}</Alert>}
        <Field label="Name" htmlFor="c-name" error={errors.name} required>
          <TextInput id="c-name" value={d.name} invalid={Boolean(errors.name)} onChange={(e) => set('name', e.target.value)} />
        </Field>
        <Field label="Sinhala name" htmlFor="c-si">
          <TextInput id="c-si" className="font-sinhala" value={d.sinhalaName} onChange={(e) => set('sinhalaName', e.target.value)} />
        </Field>
        <Field label="Web address" htmlFor="c-slug" hint={`/category/${d.slug || slugify(d.name) || '…'}`} error={errors.slug}>
          <TextInput id="c-slug" value={d.slug} onChange={(e) => set('slug', slugify(e.target.value))} />
        </Field>
        <Field label="Description" htmlFor="c-desc">
          <TextArea id="c-desc" rows={2} maxLength={300} value={d.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <Field label="Image link" htmlFor="c-img" hint="Use a product photo link from the Products page, or any https:// image." error={errors.imageUrl}>
          <TextInput id="c-img" value={d.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Colour" htmlFor="c-accent" error={errors.accentColor}>
            <input id="c-accent" type="color" value={d.accentColor} onChange={(e) => set('accentColor', e.target.value.toUpperCase())} className="h-10 w-full rounded-xl border border-abhee-ink/15 cursor-pointer" />
          </Field>
          <Field label="Tint" htmlFor="c-tint" error={errors.tintBg}>
            <input id="c-tint" type="color" value={d.tintBg} onChange={(e) => set('tintBg', e.target.value.toUpperCase())} className="h-10 w-full rounded-xl border border-abhee-ink/15 cursor-pointer" />
          </Field>
          <Field label="Order" htmlFor="c-order">
            <TextInput id="c-order" type="number" min={0} value={d.sortOrder} onChange={(e) => set('sortOrder', Number(e.target.value))} />
          </Field>
        </div>
        <Toggle label="Show in shop" checked={d.isActive} onChange={(v) => set('isActive', v)} />
      </form>
    </Dialog>
  );
}
