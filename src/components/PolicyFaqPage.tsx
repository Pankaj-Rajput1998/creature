import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  HelpCircle,
  Mail,
  Phone,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { COMPANY_INFO, HOME_FAQS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { PageRoute } from '../types';

interface PolicyFaqPageProps {
  page:
    | 'faq'
    | 'privacy-policy'
    | 'terms'
    | 'shipping-policy'
    | 'return-policy'
    | 'warranty-policy'
    | 'bulk-policy';
  onNavigate: (page: PageRoute, param?: string) => void;
}

const EXTRA_FAQS = [
  {
    q: 'Do your prices exclude or include 18% GST?',
    a: 'Displayed product unit prices are Ex-Works New Delhi base prices. Applicable 18% GST is transparently itemized at checkout and on your downloadable Tax Invoice so registered businesses can claim full GST Input Tax Credit.',
  },
  {
    q: 'What steel gauge is used in Creature Comforts almirahs, file cabinets, and lockers?',
    a: 'We fabricate commercial storage units primarily in 18 SWG to 20 SWG Prime CRCA mild steel (with 14 SWG upright angles on heavy slotted racks), treated through a 7-tank anti-rust phosphating bath and oven-baked epoxy polyester powder coat.',
  },
  {
    q: 'Can we customize locker compartments, RAL paint shades, or desk dimensions?',
    a: 'Yes. Orders of 5+ units qualify for custom RAL powder-coat color combinations, custom locker bay configurations (6 to 60 doors), engraved brass/aluminum numbering, and tailored workstation desk spans.',
  },
  {
    q: 'What payment methods do you support?',
    a: 'You can pay online via UPI, Credit/Debit Cards, or NetBanking, choose Cash on Delivery on eligible orders, or submit a formal B2B Bulk Quote for NEFT/RTGS purchase orders.',
  },
];

const POLICY_NAV: { id: PolicyFaqPageProps['page']; label: string }[] = [
  { id: 'faq', label: 'Frequently Asked Questions' },
  { id: 'shipping-policy', label: 'Shipping & Delivery Policy' },
  { id: 'return-policy', label: 'Return & Refund Policy' },
  { id: 'warranty-policy', label: 'Warranty Policy' },
  { id: 'bulk-policy', label: 'Bulk & Corporate Order Policy' },
  { id: 'privacy-policy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms & Conditions' },
];

export function PolicyFaqPage({ page, onNavigate }: PolicyFaqPageProps) {
  const { settings } = useStore();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const allFaqs = [...HOME_FAQS, ...EXTRA_FAQS];

  const titleMap: Record<PolicyFaqPageProps['page'], string> = {
    faq: 'Frequently Asked Questions',
    'privacy-policy': 'Privacy Policy',
    terms: 'Terms & Conditions',
    'shipping-policy': 'Shipping & Delivery Policy',
    'return-policy': 'Return, Cancellation & Refund Policy',
    'warranty-policy': 'Manufacturing Warranty Policy',
    'bulk-policy': 'Bulk & Institutional Order Policy',
  };

  return (
    <div className="bg-[#F3F7FC] py-10 sm:py-14">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="hover:text-[#0052CC]"
          >
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#071D49]">{titleMap[page]}</span>
        </nav>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-semibold text-slate-500">Help &amp; Governance</p>
              <nav className="mt-3 space-y-1">
                {POLICY_NAV.map((item) => {
                  const active = item.id === page;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#0052CC] font-semibold text-white'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-[#0052CC]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  );
                })}
              </nav>

              <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F3F7FC] p-4 text-xs">
                <p className="font-semibold text-[#071D49]">Need Assistance?</p>
                <p className="mt-1 text-slate-600">
                  {settings.companyName} Dispatch &amp; Billing Desk ({settings.addressLine2},{' '}
                  {settings.cityPostal})
                </p>
                <div className="mt-3 space-y-1.5">
                  <a
                    href={`tel:${settings.phone}`}
                    className="flex items-center gap-2 font-mono font-semibold text-[#0052CC] hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>{settings.phone}</span>
                  </a>
                  <a
                    href={`mailto:${settings.email}`}
                    className="flex items-center gap-2 text-slate-700 hover:text-[#0052CC]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>{settings.email}</span>
                  </a>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-8">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-10">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0052CC]">
                {page === 'faq' ? (
                  <HelpCircle className="h-4 w-4" />
                ) : page === 'shipping-policy' ? (
                  <Truck className="h-4 w-4" />
                ) : page === 'warranty-policy' ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
                <span>{settings.companyName} · Official Documentation</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#071D49] sm:text-3xl">
                {titleMap[page]}
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                GSTIN: <span className="font-mono">{settings.gstin}</span> · Proprietor:{' '}
                {COMPANY_INFO.owner}
              </p>

              {page === 'faq' && (
                <div className="mt-8 space-y-3">
                  {allFaqs.map((faq, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div
                        key={faq.q}
                        className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F3F7FC]"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                        >
                          <span className="font-display text-sm font-semibold text-[#071D49]">
                            {faq.q}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                              isOpen ? 'rotate-180 text-[#0052CC]' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="border-t border-[#E2E8F0] bg-white px-5 py-4 text-sm leading-relaxed text-slate-600">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#071D49] p-6 text-white">
                    <div>
                      <p className="font-display text-base font-bold">
                        Still have questions about specifications or tenders?
                      </p>
                      <p className="mt-1 text-xs text-slate-300">
                        Speak directly with our New Delhi furniture engineering team.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('contact')}
                      className="rounded-lg bg-[#0052CC] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#003D99]"
                    >
                      Contact Sales Desk
                    </button>
                  </div>
                </div>
              )}

              {page === 'shipping-policy' && (
                <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
                  <p>
                    <strong className="text-[#071D49]">1. Delhi NCR Direct Fleet Delivery:</strong>{' '}
                    Standard in-stock office chairs, steel almirahs, file cabinets, and storage racks
                    are dispatched via our dedicated commercial fleet across New Delhi, Noida,
                    Gurugram, Faridabad, and Ghaziabad within 2–5 business days. Orders above ₹
                    {settings.freeShippingThreshold.toLocaleString('en-IN')} qualify for zero
                    shipping charges.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">2. Pan-India Insured Transport:</strong>{' '}
                    Outstation orders across Maharashtra, Karnataka, Tamil Nadu, Telangana, Gujarat,
                    Rajasthan, Uttar Pradesh, and pan-India commercial hubs are shipped via insured
                    part-truckload (PTL) or full-truckload (FTL) carriers with edge-guarded bubble
                    and wooden crate packaging within 5–10 business days.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">3. Knock-Down vs Ready-Assembled:</strong>{' '}
                    Slotted angle racks and modular workstations ship in flat-pack kits with
                    fasteners and assembly manuals; steel almirahs and multi-door lockers ship
                    factory-welded ready to position.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">4. Order Tracking:</strong> Track live
                    dispatch milestones and docket numbers anytime inside your Account Order
                    History.
                  </p>
                </div>
              )}

              {page === 'return-policy' && (
                <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
                  <p>
                    <strong className="text-[#071D49]">1. Order Cancellations:</strong> Orders may be
                    cancelled directly from your Account section before dispatch confirmation. Custom
                    fabricated multi-color lockers or bespoke-dimension workstations cannot be
                    cancelled once powder-coating or sheet fabrication has started.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">2. Transit Damage Replacement:</strong> Every
                    shipment should be inspected at the time of unloading. In the rare event of denting,
                    glass breakage, or hydraulic malfunction during transit, report photographs within
                    48 hours to <span className="font-medium text-[#0052CC]">{settings.email}</span>{' '}
                    for priority free part replacement or unit swap.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">3. Refunds:</strong> Approved refunds for
                    prepaid online orders are processed back to the original payment method within
                    5–7 business days.
                  </p>
                </div>
              )}

              {page === 'warranty-policy' && (
                <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
                  <p>
                    <strong className="text-[#071D49]">1. Coverage Term:</strong> Steel almirahs,
                    filing cabinets, staff lockers, and slotted angle racks carry a 24–36 month
                    structural manufacturing warranty against weld failure, hinge breakage, or
                    powder-coat peeling. Ergonomic and revolving chairs include a 12–36 month warranty
                    covering Class-3/Class-4 gas lifts, wheel casters, and star bases.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">2. Exclusions:</strong> Warranty does not cover
                    normal fabric/leatherette wear, intentional overloading beyond published shelf/chair
                    ratings, unauthorized modifications, or prolonged outdoor water exposure.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">3. Claim Process:</strong> Share your Invoice
                    or Order Number with our service desk at {settings.phone} or {settings.email} for
                    spare part dispatch or Delhi NCR technician visit.
                  </p>
                </div>
              )}

              {page === 'bulk-policy' && (
                <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
                  <p>
                    <strong className="text-[#071D49]">1. Automatic Volume Discounts:</strong> Carts
                    with 5–9 units automatically receive 5% volume savings; 10–24 units receive 8%;
                    25+ units receive 12% institutional pricing. Large turnkey government/campus tenders
                    qualify for dedicated project quotes.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">2. GST Compliance &amp; B2B Billing:</strong>{' '}
                    Provide your 15-character GSTIN during checkout or bulk RFQ submission. Full tax
                    invoices under GSTIN <span className="font-mono">{settings.gstin}</span> are
                    generated automatically for corporate input credit.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">3. Floor Placement &amp; Installation:</strong>{' '}
                    Multi-unit orders within Delhi NCR and major metro hubs include coordinated floor
                    placement and alignment check.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('bulk-orders')}
                      className="rounded-lg bg-[#0052CC] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#003D99]"
                    >
                      Open Bulk Estimator &amp; Corporate RFQ Form
                    </button>
                  </div>
                </div>
              )}

              {page === 'privacy-policy' && (
                <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
                  <p>
                    <strong className="text-[#071D49]">1. Information Collected:</strong>{' '}
                    {settings.companyName} collects only the account, shipping address, contact phone,
                    and optional GSTIN details needed to authenticate your account, process orders,
                    prepare GST invoices, and respond to corporate RFQs.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">2. Payment &amp; Data Security:</strong>{' '}
                    Online card, UPI, and NetBanking payments are processed over encrypted payment
                    gateway endpoints; we never store raw card numbers or banking credentials. Account
                    records and orders are protected by Firebase Authentication and role-restricted
                    Firestore security rules.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">3. Contact &amp; Deletion Requests:</strong>{' '}
                    To update or remove account information, email{' '}
                    <span className="font-medium text-[#0052CC]">{settings.email}</span>.
                  </p>
                </div>
              )}

              {page === 'terms' && (
                <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
                  <p>
                    <strong className="text-[#071D49]">1. Commercial Terms:</strong> All sales placed
                    through {settings.companyName} (Ansari Road, Daryaganj, New Delhi - 110002) are
                    governed by Indian commercial law and subject to Delhi jurisdiction.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">2. Product Specifications:</strong> As an active
                    manufacturer, minor ergonomic hardware or gauge tolerances may be refined without
                    compromising load ratings or dimensions. RAL finish swatches shown on screen may
                    exhibit slight monitor variance from physical baked powder coats.
                  </p>
                  <p>
                    <strong className="text-[#071D49]">3. Pricing &amp; Taxes:</strong> All prices
                    are stated in Indian Rupees (₹ INR). Applicable {settings.gstRatePercent}% GST and
                    freight rules are calculated transparently prior to payment confirmation.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
