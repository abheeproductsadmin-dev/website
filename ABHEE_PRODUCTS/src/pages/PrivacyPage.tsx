import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function PrivacyPage() {
  const { settings } = useStore();
  const brand = settings?.brandName || 'ABHEE PRODUCTS';
  const email = settings?.email || 'abheeproducts@gmail.com';
  const phone = settings?.phoneNumber || '077 006 2303';

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#FDF9F0] border-b border-[#181210]/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-heading font-bold text-[#6B5B53] hover:text-[#CF0F0F] mb-8">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>
          <div className="flex items-center gap-3 mb-4">
            <span className="w-11 h-11 rounded-full bg-[#FFE52A] flex items-center justify-center text-[#181210]"><ShieldCheck className="w-5 h-5" /></span>
            <span className="text-xs font-heading font-extrabold uppercase tracking-[0.18em] text-[#CF0F0F]">Your privacy matters</span>
          </div>
          <h1 className="font-heading text-4xl sm:text-5xl font-black tracking-tight text-[#181210]">Privacy Policy</h1>
          <p className="mt-4 text-sm sm:text-base text-[#574942] max-w-2xl leading-relaxed">
            This policy explains how {brand} collects, uses, stores and protects information when you browse our website, contact us or place an order.
          </p>
          <p className="mt-5 text-xs font-semibold text-[#6B5B53]">Last updated: 11 December 2026</p>
        </div>
      </section>

      <article className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-3xl space-y-10 text-[#3F332E] text-sm sm:text-[15px] leading-7">
          <section>
            <h2 className="font-heading text-xl font-black text-[#181210] mb-3">1. Information we collect</h2>
            <p>We may collect information you provide when placing an order, submitting a contact form, or communicating with us. Depending on the interaction, this may include your name, telephone or WhatsApp number, email address, delivery address, order details, and the contents of your message.</p>
            <p className="mt-3">Our website also stores your shopping cart in your browser's local storage so that the items you select can remain in your cart when you return using the same browser. This is browser storage, not a cookie used to store your password.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-black text-[#181210] mb-3">2. How we use your information</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>To receive, process, confirm and deliver your orders.</li>
              <li>To contact you about an order, delivery, payment or customer-service request.</li>
              <li>To respond to questions, feedback and other inquiries you send us.</li>
              <li>To operate, maintain, troubleshoot and improve the website and shopping experience.</li>
              <li>To protect the store, customers and our systems against fraud, misuse and security incidents.</li>
            </ul>
            <p className="mt-3">We do not state that we use personal information for advertising profiling or sell personal information to advertisers.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-black text-[#181210] mb-3">3. Cookies, browser storage and tracking</h2>
            <p>The website currently uses browser local storage to remember shopping-cart contents. Local storage remains in your browser until it is cleared or the stored cart data is changed. You can clear it through your browser settings, but doing so may remove items saved in your cart.</p>
            <p className="mt-3">This policy does not claim that we use advertising cookies, web beacons, or third-party analytics. If such tools are introduced later, this policy should be updated to explain what they collect and how you can manage them. Your browser may also allow third-party services opened from this website to set their own cookies or collect information under their own privacy policies.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-black text-[#181210] mb-3">4. Sharing information with service providers</h2>
            <p>We may need to share relevant information with service providers that help us operate the store or fulfil your request, such as website/database hosting providers, delivery or courier services, and communication services such as WhatsApp when you choose to contact us through that service. We share only information reasonably needed for the relevant purpose.</p>
            <p className="mt-3">When you follow a link to a third-party website or service, that provider's own privacy policy and practices apply. We do not control third-party services and encourage you to review their policies before sharing information with them.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-black text-[#181210] mb-3">5. Confidentiality and security</h2>
            <p>We use reasonable technical and organisational measures intended to protect information against unauthorised access, alteration, disclosure or loss. Access to order and inquiry information should be limited to people who need it to operate the business and serve customers.</p>
            <p className="mt-3">No method of transmission or electronic storage is completely secure. We therefore cannot guarantee absolute security. Please do not send payment-card details, passwords or other highly sensitive information through ordinary contact forms or chat messages.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-black text-[#181210] mb-3">6. Retention and your choices</h2>
            <p>We keep order, contact and business records for as long as reasonably necessary to fulfil orders, provide customer support, maintain appropriate business records, resolve disputes and meet applicable legal obligations. The period may vary depending on the type of record and the reason it was collected.</p>
            <p className="mt-3">You may contact us to request access to, correction of, or deletion of personal information we hold about you. We may need to retain certain records where required for legal, accounting, security or legitimate business purposes. We may ask you to verify your identity before acting on a request.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-black text-[#181210] mb-3">7. International visitors</h2>
            <p>Our store is operated from Sri Lanka. Depending on the hosting, database, communication or other service providers used to operate the website, information may be processed or stored in locations outside the country where you are browsing from. Where relevant, we expect service providers to handle information in accordance with their applicable privacy and security commitments.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-black text-[#181210] mb-3">8. Children</h2>
            <p>This website is intended for general customers and is not designed to knowingly collect personal information from children. If you believe a child has provided personal information to us, please contact us so we can review the request.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-black text-[#181210] mb-3">9. Changes to this policy</h2>
            <p>We may update this Privacy Policy when our website, business processes, service providers or legal requirements change. The revised version will be published on this page with an updated revision date. Please review this page periodically.</p>
          </section>

          <section className="rounded-2xl bg-[#FDF9F0] border border-[#181210]/10 p-6 sm:p-8">
            <h2 className="font-heading text-xl font-black text-[#181210] mb-3">10. Contact us about privacy</h2>
            <p>If you have a privacy question or want to request access to, correction of, or deletion of your information, contact {brand}:</p>
            <div className="mt-4 space-y-2 font-semibold text-[#181210]">
              <p>Email: <a className="text-[#CF0F0F] hover:underline" href={`mailto:${email}`}>{email}</a></p>
              <p>Phone: <a className="text-[#CF0F0F] hover:underline" href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a></p>
              {settings?.businessAddress && <p>Address: {settings.businessAddress}</p>}
            </div>
          </section>

          <p className="text-xs text-[#786A63]">This page is a practical website privacy notice based on the features currently present in the supplied project. It is not legal advice. Please have the final policy reviewed against your actual business practices, hosting providers and applicable Sri Lankan law before launch.</p>
        </div>
      </article>
    </div>
  );
}
