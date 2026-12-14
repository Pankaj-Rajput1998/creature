import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { COMPANY_INFO } from '../data/catalog';
import { CategoryId, PageRoute } from '../types';

interface FooterProps {
  onNavigate: (page: PageRoute, param?: string) => void;
  onSelectCategory: (catId: CategoryId) => void;
}

export function Footer({ onNavigate, onSelectCategory }: FooterProps) {
  const { user, signInWithGoogle, categories, settings, subscribeNewsletter } = useStore();
  const [newsEmail, setNewsEmail] = useState(user?.email || '');
  const [newsStatus, setNewsStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [newsMsg, setNewsMsg] = useState('');

  const handleCategoryJump = (catId: CategoryId) => {
    onSelectCategory(catId);
    if (catId === 'all') {
      onNavigate('shop');
    } else {
      onNavigate('category', catId);
    }
  };

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    setNewsMsg('');
    if (!newsEmail.trim()) return;
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setNewsStatus('saving');
    try {
      await subscribeNewsletter(newsEmail.trim(), 'footer');
      setNewsStatus('done');
      setNewsEmail('');
      setNewsMsg('Subscribed to catalog releases and corporate pricing updates.');
    } catch (err) {
      setNewsStatus('error');
      setNewsMsg(err instanceof Error ? err.message : 'Unable to subscribe.');
    }
  };

  return (
    <footer className="border-t border-slate-800 bg-[#071D49] text-slate-300">
      <div className="w-full px-4 py-14 sm:px-6 lg:px-10 xl:px-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Column 1: Brand Intro + Contact Details + Social Links */}
          <div className="md:col-span-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-white px-2 py-1.5 shadow-xs">
                <img
                  src="/assets/aistudio/image_27e1fcd9.png"
                  alt={`${settings.companyName} logo`}
                  className="h-8 w-auto object-contain"
                />
              </div>
              <div>
                <span className="font-display text-xl font-extrabold tracking-tight text-white">
                  {settings.companyName}
                </span>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#F28C28] uppercase">
                  Smart Spaces. Stronger Storage.
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              Manufacturer and nationwide supplier of ergonomic office furniture, CRCA steel file
              cabinets, industrial staff lockers, laboratory ESD benches, hospital furniture, and
              mobile compactors.
            </p>

            <div className="mt-5 space-y-2 text-xs text-slate-300">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F28C28]" />
                <span>
                  {settings.addressLine1}, {settings.addressLine2}, {settings.cityPostal}
                </span>
              </p>
              <a
                href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`}
                className="flex items-center gap-2.5 font-mono transition-colors hover:text-white"
              >
                <Phone className="h-4 w-4 shrink-0 text-[#F28C28]" />
                <span>{settings.phone}</span>
              </a>
              <a
                href={`mailto:${settings.email}`}
                className="flex items-center gap-2.5 transition-colors hover:text-white"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#F28C28]" />
                <span>{settings.email}</span>
              </a>
            </div>

            <p className="mt-3 font-mono text-[11px] text-slate-400">
              GSTIN: {settings.gstin} · Proprietor: {COMPANY_INFO.owner}
            </p>

            <div className="mt-5 flex items-center gap-2.5">
              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 transition-colors hover:border-[#F28C28] hover:bg-[#F28C28] hover:text-white"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
              <a
                href={`mailto:${settings.email}`}
                aria-label="LinkedIn"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 transition-colors hover:border-[#F28C28] hover:bg-[#F28C28] hover:text-white"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a
                href={`mailto:${settings.email}`}
                aria-label="Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 transition-colors hover:border-[#F28C28] hover:bg-[#F28C28] hover:text-white"
              >
                <Instagram className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="md:col-span-2">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-white">
              Quick Links
            </p>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <button type="button" onClick={() => onNavigate('home')} className="hover:text-[#F28C28]">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('shop')} className="hover:text-[#F28C28]">
                  Shop All
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('bulk-orders')}
                  className="hover:text-[#F28C28]"
                >
                  Bulk Orders &amp; RFQ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('corporate-solutions')}
                  className="hover:text-[#F28C28]"
                >
                  Corporate Solutions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dealer-enquiry')}
                  className="hover:text-[#F28C28]"
                >
                  Dealer Enquiry
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#F28C28]">
                  About Us &amp; Reviews
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-[#F28C28]"
                >
                  Contact &amp; Track Order
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Policies */}
          <div className="md:col-span-2">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-white">
              Policies &amp; Help
            </p>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <button type="button" onClick={() => onNavigate('faq')} className="hover:text-[#F28C28]">
                  FAQs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy-policy')}
                  className="hover:text-[#F28C28]"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="hover:text-[#F28C28]"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('shipping-policy')}
                  className="hover:text-[#F28C28]"
                >
                  Shipping Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('return-policy')}
                  className="hover:text-[#F28C28]"
                >
                  Return &amp; Refund Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('warranty-policy')}
                  className="hover:text-[#F28C28]"
                >
                  Warranty Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('bulk-policy')}
                  className="hover:text-[#F28C28]"
                >
                  Bulk Order Terms
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: 12 Product Categories + Newsletter */}
          <div className="space-y-6 md:col-span-4">
            <div>
              <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-white">
                Product Categories
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                {categories
                  .filter((c) => c.active !== false)
                  .sort((a, b) => a.displayOrder - b.displayOrder)
                  .slice(0, 12)
                  .map((cat) => (
                    <li key={cat.id}>
                      <button
                        type="button"
                        onClick={() => handleCategoryJump(cat.id)}
                        className="text-left text-slate-300 transition-colors hover:text-[#F28C28]"
                      >
                        {cat.shortLabel}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="font-display text-xs font-bold text-white">
                Subscribe for Price Lists &amp; Releases
              </p>
              <form onSubmit={handleNewsletter} className="mt-2.5 flex gap-2">
                <input
                  type="email"
                  required
                  value={newsEmail}
                  onChange={(e) => setNewsEmail(e.target.value)}
                  placeholder="Enter work email"
                  className="h-9 flex-1 rounded-lg border border-white/20 bg-[#071D49] px-3 text-xs text-white placeholder:text-slate-400 focus:border-[#F28C28] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={newsStatus === 'saving'}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#F28C28] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#D97716]"
                >
                  <span>Join</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
              {newsMsg && (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{newsMsg}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {settings.companyName}. All rights reserved.
          </p>
          <p>{settings.cityPostal} · Office Furniture &amp; Industrial Storage Manufacturer</p>
        </div>
      </div>
    </footer>
  );
}
