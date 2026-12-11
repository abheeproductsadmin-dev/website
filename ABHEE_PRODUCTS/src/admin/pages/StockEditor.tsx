import { useState } from 'react';
import { Check } from 'lucide-react';
import { api, errorMessage } from '../api';

/** Inline stock count editor: type a number and press Enter or the tick. */
export function StockEditor({ variantId, value, onSaved }: { variantId: string; value: number; onSaved: () => void }) {
  const [draft, setDraft] = useState(String(value));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = draft !== String(value);

  const save = async () => {
    const n = Number(draft);
    if (!Number.isInteger(n) || n < 0) {
      setError('Whole number');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api(`/variants/${variantId}/stock`, { method: 'PATCH', body: { stockQuantity: n } });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <label className="sr-only" htmlFor={`stock-${variantId}`}>
        Packs in stock
      </label>
      <input
        id={`stock-${variantId}`}
        type="number"
        min={0}
        inputMode="numeric"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && dirty && void save()}
        aria-invalid={Boolean(error) || undefined}
        title={error ?? 'Packs in stock'}
        className={`w-20 rounded-lg border px-2 py-1 text-sm tabular-nums text-right focus:outline-none focus:ring-2 focus:ring-abhee-red/30 ${error ? 'border-[#DC2626]' : value <= 0 ? 'border-[#F59E0B] bg-[#FFFBEB]' : 'border-abhee-ink/15'}`}
      />
      <button
        type="button"
        onClick={() => void save()}
        disabled={!dirty || saving}
        aria-label="Save stock"
        className="p-1.5 rounded-lg text-abhee-red hover:bg-abhee-cream disabled:opacity-30 cursor-pointer disabled:cursor-default"
      >
        <Check className="w-4 h-4" />
      </button>
    </div>
  );
}
