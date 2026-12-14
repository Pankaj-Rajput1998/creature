import { FormEvent, useState } from 'react';
import { Building2, CheckCircle2, ChevronRight, Handshake, Send, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PageRoute } from '../types';

interface DealerEnquiryPageProps {
  onNavigate: (page: PageRoute, param?: string) => void;
}

export function DealerEnquiryPage({ onNavigate }: DealerEnquiryPageProps) {
  const { user, signInWithGoogle, settings, submitEnquiry } = useStore();

  const [firmName, setFirmName] = useState('');
  const [contactName, setContactName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [city, setCity] = useState('');
  const [gstin, setGstin] = useState('');
  const [businessType, setBusinessType] = useState('Retail Furniture Dealer');
  const [monthlyVolume, setMonthlyVolume] = useState('₹2,00,000 – ₹5,00,000 / month');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      await signInWithGoogle();
      return;
    }

    if (!firmName.trim() || !contactName.trim() || !phone.trim()) {
      setErrorMsg('Please provide your firm name, contact name, and phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitEnquiry({
        type: 'contact',
        customerName: contactName.trim(),
        companyName: firmName.trim(),
        phone: phone.trim(),
        email: email.trim() || user.email || '',
        city: city.trim() || 'India',
        gstin: gstin.trim().toUpperCase(),
        budgetRange: monthlyVolume,
        notes: `[Dealer & Distributor Enquiry · ${businessType}] ${
          message.trim() || 'Requesting dealer price list and territory terms.'
        }`,
      });
      setSubmittedRef(res.id);
      setMessage('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit dealer application.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F3F7FC] pb-20">
      <div className="border-b border-[#E2E8F0] bg-white py-10">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#5B6B82]">
            <button type="button" onClick={() => onNavigate('home')} className="hover:text-[#0052CC]">
              Home
            </button>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-[#17253D]">Dealer &amp; Distributor Enquiry</span>
          </nav>

          <p className="mt-4 text-xs font-semibold tracking-[0.2em] text-[#0052CC] uppercase">
            Authorized Trade Partnerships
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#071D49] sm:text-5xl">
            Dealer &amp; Trade Partner Program
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5B6B82]">
            Partner directly with {settings.companyName} for factory wholesale pricing on steel
            almirahs, multi-door lockers, filing cabinets, and ergonomic seating across India.
          </p>
        </div>
      </div>

      <div className="w-full px-4 pt-12 sm:px-6 lg:px-10 xl:px-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 rounded-sm bg-[#071D49] p-8 text-white lg:col-span-5">
            <Handshake className="h-7 w-7 text-[#18B8F0]" />
            <h2 className="font-display text-3xl font-semibold">Trade Partner Advantages</h2>
            <ul className="space-y-4 text-sm text-slate-300">
              <li className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7DD3FC]" />
                <span>
                  <strong className="block text-white">Direct Factory Margins</strong>
                  Consistent manufacturer margins on 19 commercial furniture lines with full HS-code
                  GST billing.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7DD3FC]" />
                <span>
                  <strong className="block text-white">Custom OEM &amp; Institutional Runs</strong>
                  White-label institutional color palettes, master-key locker runs, and palletized
                  north/west/south road freight.
                </span>
              </li>
            </ul>
            <div className="border-t border-white/15 pt-5 text-xs text-slate-300">
              <p>Direct Trade Desk</p>
              <p className="mt-1 font-mono text-sm font-semibold text-white">{settings.phone}</p>
              <p className="mt-0.5">{settings.email}</p>
            </div>
          </div>

          <div className="rounded-sm border border-[#E2E8F0] bg-white p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-display text-2xl font-semibold text-[#071D49]">
              Apply for Authorized Dealership
            </h2>

            {submittedRef && (
              <div className="mt-4 flex items-start gap-2.5 rounded-sm border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold">
                    Trade Application Logged — Reference {submittedRef}
                  </p>
                  <p className="mt-0.5">
                    Our Daryaganj channel manager will review your city &amp; GSTIN and share the
                    wholesale rate card shortly.
                  </p>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="mt-4 rounded-sm border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#17253D]">
                    Showroom / Firm Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={firmName}
                    onChange={(e) => setFirmName(e.target.value)}
                    placeholder="e.g., Northern Interiors & Agencies"
                    className="mt-1 h-10 w-full rounded-sm border border-[#CBD5E1] bg-[#F3F7FC] px-3 text-sm focus:border-[#0052CC] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#17253D]">
                    Contact Person *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Director or Buyer name"
                    className="mt-1 h-10 w-full rounded-sm border border-[#CBD5E1] bg-[#F3F7FC] px-3 text-sm focus:border-[#0052CC] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#17253D]">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="mt-1 h-10 w-full rounded-sm border border-[#CBD5E1] bg-[#F3F7FC] px-3 text-sm focus:border-[#0052CC] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#17253D]">Business Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@agency.in"
                    className="mt-1 h-10 w-full rounded-sm border border-[#CBD5E1] bg-[#F3F7FC] px-3 text-sm focus:border-[#0052CC] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#17253D]">City &amp; State</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Jaipur, Rajasthan"
                    className="mt-1 h-10 w-full rounded-sm border border-[#CBD5E1] bg-[#F3F7FC] px-3 text-sm focus:border-[#0052CC] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#17253D]">GSTIN</label>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    placeholder="08XXXXX0000X1Z5"
                    className="mt-1 h-10 w-full rounded-sm border border-[#CBD5E1] bg-[#F3F7FC] px-3 font-mono text-sm uppercase focus:border-[#0052CC] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#17253D]">Partner Profile</label>
                  <select
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="mt-1 h-10 w-full rounded-sm border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#0052CC] focus:outline-none"
                  >
                    <option>Retail Furniture Dealer</option>
                    <option>Regional Steel Furniture Distributor</option>
                    <option>Architect / Interior Turnkey Contractor</option>
                    <option>GeM / Government Tender Supplier</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#17253D]">
                    Estimated Monthly Volume
                  </label>
                  <select
                    value={monthlyVolume}
                    onChange={(e) => setMonthlyVolume(e.target.value)}
                    className="mt-1 h-10 w-full rounded-sm border border-[#CBD5E1] bg-white px-3 text-sm focus:border-[#0052CC] focus:outline-none"
                  >
                    <option>₹2,00,000 – ₹5,00,000 / month</option>
                    <option>₹5,00,000 – ₹15,00,000 / month</option>
                    <option>₹15,00,000+ / month</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#17253D]">
                  Primary Categories of Interest &amp; Showroom Details
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share showroom sq. ft., active territories, and target product categories..."
                  className="mt-1 w-full rounded-sm border border-[#CBD5E1] bg-[#F3F7FC] p-3 text-sm focus:border-[#0052CC] focus:bg-white focus:outline-none"
                />
              </div>

              {!user ? (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="rounded-sm bg-[#0052CC] px-6 py-3 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#003D99]"
                >
                  Sign In With Google &amp; Apply
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-sm bg-[#071D49] px-6 py-3 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#0052CC] disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{submitting ? 'Submitting...' : 'Submit Dealer Application'}</span>
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
