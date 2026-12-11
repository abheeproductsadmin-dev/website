import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/ui/SafeImage';

export function AboutPage() {
  const { settings } = useStore();

  return (
    <div className="bg-white">
      <section className="bg-[#FDF9F0] border-b border-[#181210]/10 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <p className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#CF0F0F] mb-2">
              About {settings?.brandName || 'ABHEE PRODUCTS'}
            </p>
            <h1 className="font-heading text-4xl sm:text-5xl font-black text-[#181210] leading-tight">
              Honest Sri Lankan spices prepared with <span className="font-editorial italic text-[#CF0F0F]">care</span>.
            </h1>
            <p className="mt-5 text-base text-[#3F332E] leading-relaxed whitespace-pre-line">
              {settings?.aboutStory ||
                'This is an editable brand story placeholder for ABHEE PRODUCTS. Update it anytime in the Admin Dashboard under Website Settings.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#CF0F0F] text-white font-heading text-sm font-extrabold abhee-btn-shadow"
              >
                <span>Explore Our Spices</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border-2 border-[#181210] font-heading text-sm font-extrabold text-[#181210] hover:bg-[#181210] hover:text-[#FFE52A] transition-colors"
              >
                <span>Get in Touch</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border-2 border-[#181210] shadow-[8px_8px_0px_#F99A16] aspect-[16/11]">
              <SafeImage
                src="/src/assets/images/story_spice_craft_1796998321603.jpg"
                alt="Fresh Sri Lankan spices in brass trays"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 rounded-2xl bg-[#FDF9F0] border border-[#181210]/10">
            <span className="font-display text-4xl text-[#CF0F0F]">01</span>
            <h2 className="mt-2 font-heading text-xl font-extrabold text-[#181210]">
              Clean Ingredients
            </h2>
            <p className="mt-2 text-sm text-[#574942] leading-relaxed">
              Editable quality note: Highlight how ABHEE PRODUCTS sources, cleans, and dries every batch of coriander, chilli, turmeric, and Ceylon whole spices.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-[#FDF9F0] border border-[#181210]/10">
            <span className="font-display text-4xl text-[#F99A16]">02</span>
            <h2 className="mt-2 font-heading text-xl font-extrabold text-[#181210]">
              Small-Batch Preparation
            </h2>
            <p className="mt-2 text-sm text-[#574942] leading-relaxed">
              Editable craft note: Share your roasting and milling traditions so customers understand what gives your curry powders their aroma.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-[#FDF9F0] border border-[#181210]/10">
            <span className="font-display text-4xl text-[#181210]">03</span>
            <h2 className="mt-2 font-heading text-xl font-extrabold text-[#181210]">
              Direct Customer Service
            </h2>
            <p className="mt-2 text-sm text-[#574942] leading-relaxed">
              Every order is confirmed personally over WhatsApp and packed fresh for islandwide courier delivery with Cash on Delivery.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
