import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../lib/whatsapp';

export function ContactPage() {
  const { settings } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsappNumber,
    `Hello ${settings?.brandName || 'ABHEE PRODUCTS'}, I would like to get in touch regarding your spices.`
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2 || phone.trim().length < 7 || message.trim().length < 5) {
      setError('Please enter your name, phone number, and message.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send message.');
      setSubmitted(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send your message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#CF0F0F] mb-2">
            Contact ABHEE PRODUCTS
          </p>
          <h1 className="font-heading text-4xl sm:text-5xl font-black text-[#181210]">
            Talk to our spice team.
          </h1>
          <p className="mt-3 text-base text-[#574942]">
            Reach out for retail inquiries, wholesale packs, delivery questions, or WhatsApp order help. All business contact details below are editable from the Admin Dashboard.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Contact Details Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 rounded-2xl bg-[#FFE52A] border-2 border-[#181210] shadow-[5px_5px_0px_#181210]">
              <h2 className="font-heading text-lg font-black text-[#181210]">
                Fastest Reply: WhatsApp
              </h2>
              <p className="text-sm text-[#3F332E] mt-1">
                WhatsApp Number: <strong>{settings?.phoneNumber || '077 006 2303'}</strong>
              </p>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#CF0F0F] text-white font-heading text-xs font-extrabold hover:bg-[#A60B0B] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Start WhatsApp Chat</span>
                </a>
              )}
            </div>

            <div className="p-6 rounded-2xl bg-[#FDF9F0] border border-[#181210]/10 space-y-4">
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#CF0F0F] shrink-0 mt-0.5" />
                <div>
                  <div className="font-heading text-xs font-bold uppercase tracking-wider text-[#6B5B53]">Phone</div>
                  <div className="font-heading text-sm font-bold text-[#181210]">
                    {settings?.phoneNumber || '077 006 2303'}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#CF0F0F] shrink-0 mt-0.5" />
                <div>
                  <div className="font-heading text-xs font-bold uppercase tracking-wider text-[#6B5B53]">Email</div>
                  <div className="font-heading text-sm font-bold text-[#181210]">
                    {settings?.email || 'abheeproducts@gmail.com'}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#CF0F0F] shrink-0 mt-0.5" />
                <div>
                  <div className="font-heading text-xs font-bold uppercase tracking-wider text-[#6B5B53]">Business Address</div>
                  <div className="text-sm text-[#3F332E]">
                    {settings?.businessAddress || 'No.72, Sri Rathanapala Mawatha, Waliweriya, Matara.'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form Column */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#181210]/12 p-6 sm:p-8">
            <h2 className="font-heading text-xl font-black text-[#181210] mb-5">Send Us a Message</h2>

            {submitted ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-[#15803D] mx-auto" />
                <h3 className="font-heading text-xl font-bold text-[#181210]">Message received!</h3>
                <p className="text-sm text-[#574942]">
                  Thank you for contacting ABHEE PRODUCTS. Our team will review your inquiry in the Admin Dashboard and reply shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 px-5 py-2.5 rounded-xl bg-[#FDF9F0] border border-[#181210]/15 font-heading text-xs font-bold cursor-pointer"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <p role="alert" className="p-3 rounded-xl bg-[#FEF2F2] text-[#991B1B] text-xs font-semibold">
                    {error}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-[#181210]/15 text-sm focus:outline-none focus:border-[#CF0F0F]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                      Phone / WhatsApp *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-[#181210]/15 text-sm focus:outline-none focus:border-[#CF0F0F]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-email" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                    Email (Optional)
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-[#181210]/15 text-sm focus:outline-none focus:border-[#CF0F0F]"
                  />
                </div>

                <div>
                  <label htmlFor="contact-message" className="block font-heading text-xs font-bold uppercase tracking-wider text-[#181210] mb-1.5">
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your order, wholesale inquiry, or question..."
                    className="w-full px-4 py-3 rounded-xl border border-[#181210]/15 text-sm focus:outline-none focus:border-[#CF0F0F]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#CF0F0F] text-white font-heading text-sm font-extrabold abhee-btn-shadow disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
