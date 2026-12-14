import { FormEvent, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  FileText,
  Landmark,
  Layers,
  Lock,
  MessageCircle,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PageRoute, Product } from '../types';
import { EstimatorSection } from './EstimatorSection';
import { SystemsShowcaseSection } from './SystemsShowcaseSection';

interface BulkOrdersPageProps {
  onNavigate: (page: PageRoute, param?: string) => void;
  onLoadPresetToCart: (entries: { product: Product; quantity: number }[]) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

const SOLUTIONS_PILLARS = [
  {
    icon: Building2,
    title: 'Corporate Office Setups',
    desc: 'Turnkey ergonomic seating, director desks, boardroom tables, and pedestal filing cabinets.',
  },
  {
    icon: Users,
    title: 'Institutional Campuses',
    desc: 'Heavy-duty steel bookcases, faculty almirahs, lecture room seating, and multi-tier storage.',
  },
  {
    icon: Landmark,
    title: 'Government & PSU Tenders',
    desc: 'GeM-compliant CRCA steel gauge fabrication, itemized BOQs, and full GST tax invoicing.',
  },
  {
    icon: Layers,
    title: 'Bulk Chair Supply',
    desc: 'Uniform batches of 25–500+ mesh task and conference chairs with matched upholstery.',
  },
  {
    icon: Lock,
    title: 'Custom Locker Bays',
    desc: 'Hospital, factory, school, and gym locker banks from 6 to 60 doors in custom RAL colors.',
  },
  {
    icon: FileText,
    title: 'Custom Steel Fabrication',
    desc: 'Made-to-order dimensions, master-key cam locks, and reinforced archive shelving racks.',
  },
];

export function BulkOrdersPage({
  onNavigate,
  onLoadPresetToCart,
  onOpenProduct,
  onAddToCart,
}: BulkOrdersPageProps) {
  const { user, userProfile, signInWithGoogle, submitEnquiry, settings, categories } = useStore();

  const [customerName, setCustomerName] = useState(
    userProfile?.displayName || user?.displayName || ''
  );
  const [companyName, setCompanyName] = useState(userProfile?.companyName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [email, setEmail] = useState(userProfile?.email || user?.email || '');
  const [city, setCity] = useState('New Delhi');
  const [gstin, setGstin] = useState(userProfile?.gstin || '');
  const [productCategory, setProductCategory] = useState('Ergonomic & Executive Chairs');
  const [estimatedQty, setEstimatedQty] = useState('25');
  const [budgetRange, setBudgetRange] = useState('₹1,50,000 – ₹5,00,000');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRfqSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      try {
        await signInWithGoogle();
      } catch {
        setErrorMsg('Please sign in first to submit a verified corporate RFQ.');
      }
      return;
    }

    if (!customerName.trim() || !phone.trim() || !notes.trim()) {
      setErrorMsg('Please complete your name, phone number, and project requirements.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitEnquiry({
        type: 'bulk-quote',
        customerName: customerName.trim(),
        companyName: companyName.trim(),
        phone: phone.trim(),
        email: email.trim() || user.email || '',
        city: city.trim(),
        gstin: gstin.trim().toUpperCase(),
        estimatedQty: Number(estimatedQty) || 10,
        budgetRange,
        notes: `[Category: ${productCategory}] ${notes.trim()}`,
      });
      setSubmittedRef(res.id);
      setNotes('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit bulk RFQ. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappB2B = encodeURIComponent(
    `Hello Creature Comforts Corporate Desk, we would like a bulk quotation for ${productCategory} (Approx Qty: ${estimatedQty}).`
  );

  return (
    <div className="bg-[#F3F7FC]">
      <div className="border-b border-[#E2E8F0] bg-white py-10">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#5B6B82]">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#0052CC]"
            >
              Home
            </button>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-[#071D49]">
              Corporate &amp; Institutional Solutions
            </span>
          </nav>

          <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0052CC]">
                Factory-Direct B2B Procurement
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[#071D49] sm:text-5xl">
                Furniture Solutions Designed for Businesses.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5B6B82]">
                Serving corporate offices, IT parks, schools, hospitals, architects, and government
                departments with custom dimensions, multi-color epoxy powder coating, and 18% GST
                input-credit invoices.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="rounded-sm border border-[#E2E8F0] bg-[#F3F7FC] px-4 py-2.5 text-xs">
                <span className="block text-[#5B6B82]">Volume Tier Savings</span>
                <span className="font-mono font-bold text-[#0052CC]">Up to 12% Off</span>
              </div>
              <div className="rounded-sm border border-[#E2E8F0] bg-[#F3F7FC] px-4 py-2.5 text-xs">
                <span className="block text-[#5B6B82]">GSTIN Billing</span>
                <span className="font-mono font-bold text-[#071D49]">{settings.gstin}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 6 Institutional Capabilities Grid */}
      <section className="border-b border-[#E2E8F0] bg-[#F3F7FC] py-12">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SOLUTIONS_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-sm border border-[#E2E8F0] bg-white p-6"
                >
                  <Icon className="h-5 w-5 text-[#0052CC]" />
                  <h2 className="mt-3 font-display text-xl font-semibold text-[#071D49]">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5B6B82]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bulk RFQ Submission Section */}
      <section className="border-b border-[#E2E8F0] bg-white py-14">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="rounded-sm border border-[#071D49] bg-[#071D49] p-7 text-white lg:col-span-5">
              <Building2 className="h-6 w-6 text-[#18B8F0]" />
              <h2 className="mt-3 font-display text-2xl font-semibold">
                Why Partner With {settings.companyName}?
              </h2>
              <ul className="mt-5 space-y-4 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#18B8F0]" />
                  <span>
                    <strong className="text-white">Dedicated Proforma &amp; Tender Quotations:</strong>{' '}
                    Same-day itemized quotation with HS codes and GST split.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#18B8F0]" />
                  <span>
                    <strong className="text-white">Custom Fabrication &amp; RAL Shades:</strong>{' '}
                    Choose custom dimensions, lock keyways (master-key/padlock/digital), and brand
                    powder-coat palettes.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#18B8F0]" />
                  <span>
                    <strong className="text-white">Pan-India Fleet &amp; Installation:</strong>{' '}
                    Free fleet delivery across Delhi NCR above ₹
                    {settings.freeShippingThreshold.toLocaleString('en-IN')} and insured pan-India
                    freight.
                  </span>
                </li>
              </ul>

              <div className="mt-8 space-y-3 border-t border-white/15 pt-5 text-xs text-slate-300">
                <p>Need immediate assistance on a project BOQ?</p>
                <p className="font-mono text-sm font-bold text-white">{settings.phone}</p>
                <a
                  href={`https://wa.me/${settings.whatsappNumber}?text=${whatsappB2B}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-sm bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Corporate Desk</span>
                </a>
              </div>
            </div>

            <div className="rounded-sm border border-[#E2E8F0] bg-[#F3F7FC] p-6 sm:p-8 lg:col-span-7">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0052CC]">
                <FileText className="h-4 w-4" />
                <span>Request Official Corporate / B2B Quote</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#071D49]">
                Submit Bulk Procurement Requirement
              </h2>

              {submittedRef && (
                <div className="mt-4 flex items-start gap-3 rounded-sm border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-semibold">
                      Corporate RFQ Logged — Reference {submittedRef}
                    </p>
                    <p className="mt-0.5">
                      Our sales desk will prepare your itemized GST quotation within 24 business
                      hours. Track status anytime inside your Account.
                    </p>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="mt-4 rounded-sm border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleRfqSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#17253D]">
                      Contact Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your full name"
                      className="mt-1 w-full rounded-sm border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#17253D]">
                      Company / Institution Name
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g., Horizon Tech Pvt. Ltd."
                      className="mt-1 w-full rounded-sm border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#17253D]">
                      Mobile Number (+91) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="mt-1 w-full rounded-sm border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#17253D]">
                      Official Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="procurement@company.in"
                      className="mt-1 w-full rounded-sm border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#17253D]">
                      Primary Product Category
                    </label>
                    <select
                      value={productCategory}
                      onChange={(e) => setProductCategory(e.target.value)}
                      className="mt-1 w-full rounded-sm border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                      <option value="Full Office Turnkey Package">
                        Full Office Turnkey Package
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#17253D]">
                      Delivery City / State
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g., Noida, UP"
                      className="mt-1 w-full rounded-sm border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#17253D]">
                      Company GSTIN (Optional)
                    </label>
                    <input
                      type="text"
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      placeholder="07XXXXX0000X1Z5"
                      className="mt-1 w-full rounded-sm border border-[#E2E8F0] bg-white px-3.5 py-2 font-mono text-sm uppercase focus:border-[#0052CC] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-[#17253D]">
                        Total Units
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={estimatedQty}
                        onChange={(e) => setEstimatedQty(e.target.value)}
                        className="mt-1 w-full rounded-sm border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-sm focus:border-[#0052CC] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#17253D]">
                        Budget Range
                      </label>
                      <select
                        value={budgetRange}
                        onChange={(e) => setBudgetRange(e.target.value)}
                        className="mt-1 w-full rounded-sm border border-[#E2E8F0] bg-white px-2 py-2 text-xs focus:border-[#0052CC] focus:outline-none"
                      >
                        <option value="₹50,000 – ₹1,50,000">₹50K – ₹1.5L</option>
                        <option value="₹1,50,000 – ₹5,00,000">₹1.5L – ₹5L</option>
                        <option value="₹5,00,000 – ₹15,00,000">₹5L – ₹15L</option>
                        <option value="₹15,00,000+">₹15L+</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#17253D]">
                    Furniture List, Specifications &amp; Timeline *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., 40 Ergonomic Mesh Chairs, 12 Steel Almirahs (18 SWG), 6 Four-Drawer File Cabinets needed in Gurugram by next month..."
                    className="mt-1 w-full rounded-sm border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {!user ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('account')}
                      className="inline-flex items-center gap-2 rounded-sm bg-[#0052CC] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#003D99]"
                    >
                      <span>Sign In / Register to Submit RFQ</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-sm bg-[#0052CC] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#003D99] disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" />
                      <span>{submitting ? 'Submitting RFQ...' : 'Submit Bulk Quote Request'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onNavigate('bulk-policy')}
                    className="text-xs font-semibold text-[#0052CC] hover:underline"
                  >
                    Read Bulk Order Terms
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      <EstimatorSection onLoadPresetToCart={onLoadPresetToCart} />
      <SystemsShowcaseSection
        onInspectProduct={onOpenProduct}
        onAddToCart={onAddToCart}
      />
    </div>
  );
}
