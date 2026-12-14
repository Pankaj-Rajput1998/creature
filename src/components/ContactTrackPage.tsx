import { FormEvent, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Send,
} from 'lucide-react';
import { COMPANY_INFO, formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { PageRoute } from '../types';

interface ContactTrackPageProps {
  onNavigate: (page: PageRoute, param?: string) => void;
}

export function ContactTrackPage({ onNavigate }: ContactTrackPageProps) {
  const {
    user,
    userProfile,
    signInWithGoogle,
    userOrders,
    userEnquiries,
    settings,
    submitEnquiry,
  } = useStore();

  const [reqText, setReqText] = useState('');
  const [reqPhone, setReqPhone] = useState(userProfile?.phone || '');
  const [reqName, setReqName] = useState(userProfile?.displayName || user?.displayName || '');
  const [reqEmail, setReqEmail] = useState(userProfile?.email || user?.email || '');
  const [reqCity, setReqCity] = useState('New Delhi');
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [trackQuery, setTrackQuery] = useState('');

  const handleQuickSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      await signInWithGoogle();
      return;
    }

    if (!reqText.trim() || !reqPhone.trim() || !reqName.trim()) {
      setErrorMsg('Please fill your name, phone, and requirement.');
      return;
    }

    setSubmitting(true);
    try {
      const rec = await submitEnquiry({
        type: 'contact',
        customerName: reqName.trim(),
        phone: reqPhone.trim(),
        email: reqEmail.trim() || user.email || '',
        city: reqCity.trim(),
        notes: reqText.trim(),
      });
      setTicketId(rec.id);
      setReqText('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to send enquiry. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedField(label);
    window.setTimeout(() => setCopiedField(null), 2000);
  };

  const q = trackQuery.trim().toLowerCase();
  const matchedOrder = q
    ? userOrders.find(
        (o) =>
          o.orderNumber.toLowerCase() === q ||
          o.id.toLowerCase() === q ||
          o.phone.includes(trackQuery.trim())
      )
    : null;

  const matchedEnquiry =
    !matchedOrder && q
      ? userEnquiries.find(
          (enq) =>
            enq.id.toLowerCase() === q || enq.phone.includes(trackQuery.trim())
        )
      : null;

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
          <span className="font-medium text-slate-900">Contact &amp; Track Order</span>
        </nav>

        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left: Showroom & Track Order Box */}
          <div className="space-y-8 lg:col-span-6">
            <div>
              <p className="text-xs font-medium text-[#0052CC]">Daryaganj Showroom &amp; Office</p>
              <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#071D49]">
                Visit or Contact {settings.companyName}
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Speak directly with proprietor {COMPANY_INFO.owner} &amp; sales desk for showroom
                visits, sample inspections, and bulk institutional tenders.
              </p>

              <div className="mt-6 space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0052CC]" />
                  <div>
                    <p className="font-semibold text-[#071D49]">Showroom &amp; Dispatch Hub</p>
                    <p className="text-slate-600">
                      {settings.addressLine1}, {settings.addressLine2}, {settings.cityPostal}
                    </p>
                    <a
                      href="https://maps.google.com/?q=Ansari+Road+Daryaganj+New+Delhi+110002"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0052CC] hover:underline"
                    >
                      <span>Open Directions on Google Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-[#0052CC]" />
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${settings.phone}`}
                      className="font-mono font-semibold text-[#071D49] hover:text-[#0052CC]"
                    >
                      {settings.phone}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy('phone', settings.phone)}
                      aria-label="Copy phone number"
                      className="text-slate-400 hover:text-[#0052CC]"
                    >
                      {copiedField === 'phone' ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-[#0052CC]" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-slate-800 hover:text-[#0052CC]"
                  >
                    {settings.email}
                  </a>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>GSTIN: {settings.gstin}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleCopy('gst', settings.gstin)}
                      className="font-medium text-[#0052CC] hover:underline"
                    >
                      {copiedField === 'gst' ? 'Copied!' : 'Copy GSTIN'}
                    </button>
                    <a
                      href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
                        'Hello Creature Comforts, I would like to enquire about office furniture.'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp Sales</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Track Order / Quote Status */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <h2 className="font-display text-lg font-semibold text-[#071D49]">
                Track Order or Quote Reference
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Enter your Order Number (e.g. CC-2026-XXXXX) or phone number.
              </p>

              <div className="relative mt-3">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="Enter reference ID or phone..."
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F3F7FC] py-2.5 pr-4 pl-9 font-mono text-xs focus:border-[#0052CC] focus:bg-white focus:outline-none"
                />
              </div>

              {trackQuery.trim() && (
                <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F3F7FC] p-4 text-xs">
                  {matchedOrder ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-semibold text-[#071D49]">
                        <span className="font-mono">{matchedOrder.orderNumber}</span>
                        <span className="rounded-md bg-[#0052CC]/10 px-2 py-0.5 text-[#0052CC]">
                          {matchedOrder.status}
                        </span>
                      </div>
                      <p className="text-slate-600">
                        Customer: {matchedOrder.customerName} · {matchedOrder.shippingAddress.city}
                      </p>
                      {matchedOrder.trackingNote && (
                        <p className="text-slate-600">{matchedOrder.trackingNote}</p>
                      )}
                      <p className="font-mono font-semibold text-slate-900">
                        Total: {formatINR(matchedOrder.totalAmount)} ({matchedOrder.paymentStatus})
                      </p>
                    </div>
                  ) : matchedEnquiry ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-semibold text-[#071D49]">
                        <span className="font-mono">{matchedEnquiry.id}</span>
                        <span className="text-[#0052CC]">{matchedEnquiry.status}</span>
                      </div>
                      <p className="text-slate-600">
                        {matchedEnquiry.customerName} · {matchedEnquiry.createdAtText}
                      </p>
                    </div>
                  ) : (
                    <p className="text-slate-500">
                      {!user
                        ? 'Please sign in to your Account to inspect your personal order history and tracking numbers.'
                        : `No signed-in order or enquiry matched "${trackQuery}". View all orders inside My Account.`}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Direct Requirement Form & Map */}
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
              <h2 className="font-display text-xl font-semibold text-[#071D49]">
                Send Custom Order or Support Message
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Need custom dimensions, RAL powder-coat shades, or showroom appointment details?
              </p>

              {ticketId && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <p className="font-semibold">Enquiry Logged — Reference {ticketId}</p>
                  <p className="mt-0.5 text-xs text-emerald-800">
                    Our Daryaganj sales desk will reach out shortly. You can track {ticketId} in
                    your Account.
                  </p>
                </div>
              )}

              {errorMsg && (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleQuickSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Describe Your Requirement *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={reqText}
                    onChange={(e) => setReqText(e.target.value)}
                    placeholder="e.g., Need 12 Executive Chairs and 8 Four-Drawer File Cabinets delivered to Noida..."
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F3F7FC] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0052CC] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Your Name / Firm *
                    </label>
                    <input
                      type="text"
                      required
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                      placeholder="Full name or company"
                      className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F3F7FC] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0052CC] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Mobile Number (+91) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={reqPhone}
                      onChange={(e) => setReqPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F3F7FC] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0052CC] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Email</label>
                    <input
                      type="email"
                      value={reqEmail}
                      onChange={(e) => setReqEmail(e.target.value)}
                      placeholder="name@company.in"
                      className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F3F7FC] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0052CC] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">City</label>
                    <input
                      type="text"
                      value={reqCity}
                      onChange={(e) => setReqCity(e.target.value)}
                      placeholder="New Delhi"
                      className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F3F7FC] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0052CC] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {!user ? (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0052CC] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#003D99]"
                  >
                    <span>Sign In With Google &amp; Send Enquiry</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0052CC] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#003D99] disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    <span>{submitting ? 'Submitting...' : 'Send Enquiry Now'}</span>
                  </button>
                )}
              </form>
            </div>

            {/* Embedded Location Map */}
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
              <iframe
                title="Creature Comforts Daryaganj Showroom Location"
                src="https://maps.google.com/maps?q=Ansari%20Road%20Daryaganj%20New%20Delhi%20110002&t=&z=15&ie=UTF8&iwloc=&output=embed"
                loading="lazy"
                className="h-56 w-full border-0"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
