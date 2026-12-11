import { Link } from 'react-router-dom';
import { ArrowLeft, PackageCheck, Ban, RefreshCw } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function CancellationRefundPage() {
  const { settings } = useStore();
  const brand = settings?.brandName || 'ABHEE PRODUCTS';

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#FDF9F0] border-b border-[#181210]/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-heading font-bold text-[#6B5B53] hover:text-[#CF0F0F] mb-8">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>
          <div className="flex items-center gap-3 mb-4">
            <span className="w-11 h-11 rounded-full bg-[#FFE52A] flex items-center justify-center text-[#181210]"><PackageCheck className="w-5 h-5" /></span>
            <span className="text-xs font-heading font-extrabold uppercase tracking-[0.18em] text-[#CF0F0F]">Orders & replacements</span>
          </div>
          <h1 className="font-heading text-4xl sm:text-5xl font-black tracking-tight text-[#181210]">Cancellation & Refund Policy</h1>
          <p className="mt-4 text-sm sm:text-base text-[#574942] max-w-2xl leading-relaxed">
            Please read this policy before placing an order with {brand}.
          </p>
          <p className="mt-5 text-xs font-semibold text-[#6B5B53]">Last updated: 11 December 2026</p>
        </div>
      </section>

      <article className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-3xl space-y-8 text-[#3F332E] text-sm sm:text-[15px] leading-7">
          <section className="rounded-2xl border border-[#181210]/10 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-3">
              <Ban className="w-5 h-5 text-[#CF0F0F]" />
              <h2 className="font-heading text-xl font-black text-[#181210]">1. Order cancellations</h2>
            </div>
            <p>We do not accept cancellation requests initiated by customers. Please review your order carefully before completing your purchase.</p>
          </section>

          <section className="rounded-2xl border border-[#181210]/10 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-3">
              <RefreshCw className="w-5 h-5 text-[#CF0F0F]" />
              <h2 className="font-heading text-xl font-black text-[#181210]">2. Refunds and replacements</h2>
            </div>
            <p>We do not offer refunds. If a packet has a manufacturing defect, we will replace the affected packet.</p>
            <p className="mt-3">Replacement is limited to packets with a manufacturing defect. This policy does not promise cash refunds.</p>
          </section>

          <p className="text-xs text-[#786A63]">For questions about an order or a manufacturing defect, please contact {brand} through the details on our <Link to="/contact" className="font-semibold text-[#CF0F0F] hover:underline">Contact page</Link>.</p>
        </div>
      </article>
    </div>
  );
}
