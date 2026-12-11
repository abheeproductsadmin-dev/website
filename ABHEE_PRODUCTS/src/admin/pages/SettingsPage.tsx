import { useEffect, useState, type FormEvent } from 'react';
import type { SiteSettings } from '../../types/store';
import { api, ApiError, errorMessage } from '../api';
import { useApi } from '../hooks';
import { Alert, Button, Card, Field, PageHeader, Spinner, TextArea, TextInput, Toggle } from '../ui';

type Draft = Omit<SiteSettings, 'deliveryChargeLkr' | 'freeDeliveryThresholdLkr'> & { deliveryChargeLkr: string; freeDeliveryThresholdLkr: string };

export function SettingsPage() {
  const { data, error, loading } = useApi<{ settings: SiteSettings }>('/settings');
  const [d, setD] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data)
      setD({
        ...data.settings,
        deliveryChargeLkr: String(data.settings.deliveryChargeLkr ?? 0),
        freeDeliveryThresholdLkr: data.settings.freeDeliveryThresholdLkr ? String(data.settings.freeDeliveryThresholdLkr) : '',
      });
  }, [data]);

  if (loading && !d) return <Spinner />;
  if (error) return <Alert>{error}</Alert>;
  if (!d) return null;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => (x ? { ...x, [k]: v } : x));
    setSaved(false);
    if (errors[k as string]) setErrors((e) => ({ ...e, [k]: '' }));
  };
  const text = (k: keyof Draft, label: string, opts: { hint?: string; type?: string; rows?: number; placeholder?: string; required?: boolean } = {}) => (
    <Field label={label} htmlFor={`s-${k}`} hint={opts.hint} error={errors[k]} required={opts.required}>
      {opts.rows ? (
        <TextArea id={`s-${k}`} rows={opts.rows} value={String(d[k] ?? '')} invalid={Boolean(errors[k])} onChange={(e) => set(k, e.target.value as never)} />
      ) : (
        <TextInput id={`s-${k}`} type={opts.type ?? 'text'} placeholder={opts.placeholder} value={String(d[k] ?? '')} invalid={Boolean(errors[k])} onChange={(e) => set(k, e.target.value as never)} />
      )}
    </Field>
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      const { id: _id, updatedAt: _u, ...rest } = d;
      await api('/settings', {
        method: 'PUT',
        body: { ...rest, deliveryChargeLkr: Number(d.deliveryChargeLkr) || 0, freeDeliveryThresholdLkr: d.freeDeliveryThresholdLkr ? Number(d.freeDeliveryThresholdLkr) : null },
      });
      setSaved(true);
      setErrors({});
    } catch (err) {
      setSaveError(errorMessage(err));
      if (err instanceof ApiError) setErrors(err.fieldErrors);
    } finally {
      setSaving(false);
      window.scrollTo({ top: 0 });
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader title="Store settings" description="Contact details, delivery and the words on your home page." actions={<Button type="submit" loading={saving}>Save settings</Button>} />
      <div className="space-y-4 mb-6">
        {saved && <Alert tone="success">Saved. The shop shows the change within a minute.</Alert>}
        {saveError && <Alert>{saveError}</Alert>}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Ordering">
          <div className="space-y-4">
            <Toggle label="Accept online orders" description="Turn off for holidays. Customers will be asked to message you on WhatsApp instead." checked={d.ordersEnabled} onChange={(v) => set('ordersEnabled', v)} />
            {text('whatsappNumber', 'WhatsApp number', { hint: 'With country code, no + or spaces. Orders are sent here, e.g. 94770062303.', required: true })}
            <div className="grid gap-4 sm:grid-cols-2">
              {text('deliveryChargeLkr', 'Delivery charge (Rs.)', { type: 'number', hint: '0 = "to be confirmed" on WhatsApp.' })}
              {text('freeDeliveryThresholdLkr', 'Free delivery from (Rs.)', { type: 'number', hint: 'Leave empty for none.' })}
            </div>
            {text('deliveryNote', 'Delivery note', { hint: 'Shown when the delivery charge is 0.' })}
          </div>
        </Card>
        <Card title="Business details">
          <div className="space-y-4">
            {text('brandName', 'Store name', { required: true })}
            {text('email', 'Store email', { type: 'email', required: true })}
            {text('phoneNumber', 'Phone number')}
            {text('businessAddress', 'Address', { rows: 2 })}
            {text('logoUrl', 'Logo link')}
          </div>
        </Card>
        <Card title="Home page">
          <div className="space-y-4">
            {text('announcementBar', 'Announcement bar', { rows: 2 })}
            {text('heroHeadline', 'Main headline')}
            {text('heroSubheadline', 'Sub-headline', { rows: 2 })}
            {text('promoTitle', 'Promotion title')}
            {text('promoSubtitle', 'Promotion text', { rows: 2 })}
          </div>
        </Card>
        <Card title="About and social">
          <div className="space-y-4">
            {text('aboutStory', 'Your story (About page)', { rows: 6 })}
            {text('socialFacebook', 'Facebook link', { placeholder: 'https://facebook.com/…' })}
            {text('socialInstagram', 'Instagram link', { placeholder: 'https://instagram.com/…' })}
            {text('socialTiktok', 'TikTok link', { placeholder: 'https://tiktok.com/@…' })}
          </div>
        </Card>
      </div>
    </form>
  );
}
