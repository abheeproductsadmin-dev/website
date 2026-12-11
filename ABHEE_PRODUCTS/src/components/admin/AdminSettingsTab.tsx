import { useState } from 'react';
import { Save } from 'lucide-react';
import type { ContactInquiry, SiteSettings } from '../../types/store';

interface AdminSettingsTabProps {
  settings: SiteSettings;
  inquiries: ContactInquiry[];
  token: string;
  onRefresh: () => Promise<void>;
}

export function AdminSettingsTab({ settings, inquiries, token, onRefresh }: AdminSettingsTabProps) {
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          brandName: draft.brandName,
          logoUrl: draft.logoUrl,
          whatsappNumber: draft.whatsappNumber,
          phoneNumber: draft.phoneNumber,
          email: draft.email,
          businessAddress: draft.businessAddress,
          deliveryChargeLkr: Number(draft.deliveryChargeLkr) || 0,
          deliveryNote: draft.deliveryNote,
          announcementBar: draft.announcementBar,
          heroHeadline: draft.heroHeadline,
          heroSubheadline: draft.heroSubheadline,
          promoTitle: draft.promoTitle,
          promoSubtitle: draft.promoSubtitle,
          socialFacebook: draft.socialFacebook,
          socialInstagram: draft.socialInstagram,
          socialTiktok: draft.socialTiktok,
          aboutStory: draft.aboutStory,
        }),
      });
      if (!res.ok) throw new Error('Unable to save website settings.');
      await onRefresh();
      setFeedback('Website settings saved and published to storefront.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-[#181210]/12 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#181210]/10">
          <div>
            <h2 className="font-heading text-xl font-black text-[#181210]">Website &amp; WhatsApp Settings</h2>
            <p className="text-xs text-[#574942]">
              Update your WhatsApp ordering number, contact details, delivery fee, and homepage banners.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#CF0F0F] text-white font-heading text-xs font-extrabold abhee-btn-shadow cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>

        {feedback && (
          <p role="status" className="px-4 py-2.5 rounded-xl bg-[#FDF9F0] border border-[#181210]/12 text-xs font-heading font-bold text-[#181210]">
            {feedback}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="set-brand" className="block text-xs font-heading font-bold mb-1">Brand Name</label>
            <input
              id="set-brand"
              value={draft.brandName}
              onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-wa" className="block text-xs font-heading font-bold mb-1">
              WhatsApp Order Number (e.g. 94771234567)
            </label>
            <input
              id="set-wa"
              value={draft.whatsappNumber}
              onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-phone" className="block text-xs font-heading font-bold mb-1">Phone Number</label>
            <input
              id="set-phone"
              value={draft.phoneNumber}
              onChange={(e) => setDraft({ ...draft, phoneNumber: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-email" className="block text-xs font-heading font-bold mb-1">Email Address</label>
            <input
              id="set-email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-delivery-fee" className="block text-xs font-heading font-bold mb-1">
              Flat Delivery Charge (Rs., 0 = To be confirmed)
            </label>
            <input
              id="set-delivery-fee"
              type="number"
              min={0}
              value={draft.deliveryChargeLkr}
              onChange={(e) => setDraft({ ...draft, deliveryChargeLkr: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-delivery-note" className="block text-xs font-heading font-bold mb-1">Delivery Note</label>
            <input
              id="set-delivery-note"
              value={draft.deliveryNote}
              onChange={(e) => setDraft({ ...draft, deliveryNote: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="set-address" className="block text-xs font-heading font-bold mb-1">Business Address</label>
          <input
            id="set-address"
            value={draft.businessAddress}
            onChange={(e) => setDraft({ ...draft, businessAddress: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
          />
        </div>

        <div>
          <label htmlFor="set-announcement" className="block text-xs font-heading font-bold mb-1">
            Top Announcement Bar Text
          </label>
          <input
            id="set-announcement"
            value={draft.announcementBar}
            onChange={(e) => setDraft({ ...draft, announcementBar: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-hero-headline" className="block text-xs font-heading font-bold mb-1">Hero Headline</label>
            <input
              id="set-hero-headline"
              value={draft.heroHeadline}
              onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-promo-title" className="block text-xs font-heading font-bold mb-1">Spotlight Promo Title</label>
            <input
              id="set-promo-title"
              value={draft.promoTitle}
              onChange={(e) => setDraft({ ...draft, promoTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="set-about" className="block text-xs font-heading font-bold mb-1">About Brand Story</label>
          <textarea
            id="set-about"
            rows={4}
            value={draft.aboutStory}
            onChange={(e) => setDraft({ ...draft, aboutStory: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#181210]/15 text-sm"
          />
        </div>
      </form>

      {/* Contact Inquiries List */}
      <div className="bg-white rounded-2xl border border-[#181210]/12 p-6">
        <h3 className="font-heading text-lg font-black text-[#181210] mb-4">
          Customer Contact Inquiries ({inquiries.length})
        </h3>
        {inquiries.length === 0 ? (
          <p className="text-xs text-[#574942]">No contact messages yet.</p>
        ) : (
          <div className="divide-y divide-[#181210]/8">
            {inquiries.map((inq) => (
              <div key={inq.id} className="py-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-heading font-bold text-[#181210]">
                    {inq.name} · {inq.phone} {inq.email ? `· ${inq.email}` : ''}
                  </span>
                  <span className="text-[#6B5B53] tabular-nums">
                    {new Date(inq.createdAt).toLocaleString('en-LK')}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#3F332E]">{inq.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
