import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Lock,
  ShieldCheck,
  Tag,
  Truck,
} from 'lucide-react';
import { formatINR, getVolumeDiscountRate } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import {
  OrderRecord,
  PageRoute,
  PaymentMethod,
  PaymentStatus,
  SubmittedEnquiry,
} from '../types';
import { downloadInvoiceFile } from '../utils/invoice';

interface CheckoutPageProps {
  onNavigate: (page: PageRoute, param?: string) => void;
}

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutPage({ onNavigate }: CheckoutPageProps) {
  const {
    user,
    userProfile,
    signInWithGoogle,
    cartItems,
    coupons,
    settings,
    placeOrder,
    submitEnquiry,
    clearCart,
  } = useStore();

  const [checkoutType, setCheckoutType] = useState<'direct' | 'rfq'>('direct');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [customerName, setCustomerName] = useState(
    userProfile?.displayName || user?.displayName || ''
  );
  const [email, setEmail] = useState(userProfile?.email || user?.email || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [companyName, setCompanyName] = useState(userProfile?.companyName || '');
  const [gstin, setGstin] = useState(userProfile?.gstin || '');

  const [line1, setLine1] = useState(userProfile?.addresses?.[0]?.line1 || '');
  const [line2, setLine2] = useState(userProfile?.addresses?.[0]?.line2 || '');
  const [city, setCity] = useState(userProfile?.addresses?.[0]?.city || 'New Delhi');
  const [stateName, setStateName] = useState(userProfile?.addresses?.[0]?.state || 'Delhi');
  const [pincode, setPincode] = useState(userProfile?.addresses?.[0]?.pincode || '110002');
  const [rfqNotes, setRfqNotes] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>('');
  const [couponFeedback, setCouponFeedback] = useState<string>('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [gatewayMode, setGatewayMode] = useState<'razorpay' | 'test_mode' | 'unconfigured'>(
    'test_mode'
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [confirmedRfq, setConfirmedRfq] = useState<SubmittedEnquiry | null>(null);

  const hasQuoteItems = cartItems.some((ci) => ci.product.priceOnRequest);

  useEffect(() => {
    if (hasQuoteItems) {
      setCheckoutType('rfq');
    }
  }, [hasQuoteItems]);

  useEffect(() => {
    if (userProfile) {
      if (!customerName) setCustomerName(userProfile.displayName || '');
      if (!email) setEmail(userProfile.email || '');
      if (!phone && userProfile.phone) setPhone(userProfile.phone);
      if (!companyName && userProfile.companyName) setCompanyName(userProfile.companyName);
      if (!gstin && userProfile.gstin) setGstin(userProfile.gstin);
      if (!line1 && userProfile.addresses?.[0]) {
        const a = userProfile.addresses[0];
        setLine1(a.line1);
        setLine2(a.line2 || '');
        setCity(a.city);
        setStateName(a.state);
        setPincode(a.pincode);
      }
    }
  }, [userProfile]);

  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((d: { mode?: 'razorpay' | 'test_mode' | 'unconfigured' }) => {
        if (d.mode) {
          setGatewayMode(d.mode);
          if (d.mode === 'unconfigured' && settings.codEnabled) {
            setPaymentMethod('COD');
          }
        }
      })
      .catch(() => setGatewayMode('test_mode'));
  }, [settings.codEnabled]);

  const totalUnits = cartItems.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cartItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const volumeDiscount = Math.round(subtotal * getVolumeDiscountRate(totalUnits));

  const matchedCoupon = coupons.find(
    (c) => c.active && c.code.toUpperCase() === appliedCouponCode.toUpperCase()
  );
  const couponDiscount = (() => {
    if (!matchedCoupon || subtotal < matchedCoupon.minOrderAmount) return 0;
    const raw =
      matchedCoupon.discountType === 'percent'
        ? Math.round((subtotal * matchedCoupon.discountValue) / 100)
        : matchedCoupon.discountValue;
    return matchedCoupon.maxDiscount ? Math.min(raw, matchedCoupon.maxDiscount) : raw;
  })();

  const discountAmount = Math.max(volumeDiscount, couponDiscount);
  const taxable = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    taxable === 0 || taxable >= settings.freeShippingThreshold ? 0 : settings.flatShippingFee;
  const gstAmount = Math.round(taxable * (settings.gstRatePercent / 100));
  const grandTotal = taxable + shippingFee + gstAmount;

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const found = coupons.find((c) => c.active && c.code.toUpperCase() === code);
    if (!found) {
      setCouponFeedback('Coupon code not found or inactive.');
      return;
    }
    if (subtotal < found.minOrderAmount) {
      setCouponFeedback(
        `Minimum order of ${formatINR(found.minOrderAmount)} required for ${found.code}.`
      );
      return;
    }
    setAppliedCouponCode(found.code);
    setCouponFeedback(`Applied ${found.code}: ${found.description}`);
  };

  const handleSubmitRfqFromCheckout = async () => {
    setErrorMsg('');
    if (!customerName.trim() || !phone.trim() || !email.trim()) {
      setErrorMsg('Please enter your Name, Phone, and Email to submit the quotation request.');
      return;
    }
    setSubmitting(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
        if (!currentUser) {
          setErrorMsg('Sign-in is required to track your formal quotation request.');
          setSubmitting(false);
          return;
        }
      }
      const record = await submitEnquiry({
        type: 'bulk-quote',
        customerName: customerName.trim(),
        companyName: companyName.trim(),
        phone: phone.trim(),
        email: (email || currentUser.email || '').trim(),
        city: `${city.trim()}, ${stateName.trim()} - ${pincode.trim()}`,
        gstin: gstin.trim(),
        estimatedQty: totalUnits,
        notes:
          rfqNotes.trim() ||
          'Submitted directly from Cart / Checkout RFQ Desk. Please share formal B2B quotation with freight.',
        items: cartItems.map((ci) => ({
          sku: ci.product.sku,
          name: ci.product.name,
          quantity: ci.quantity,
          unitPrice: ci.product.price,
          finish: ci.selectedFinish,
        })),
        totalEstimated: grandTotal,
      });
      clearCart();
      setConfirmedRfq(record);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit quotation request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
        if (!currentUser) {
          setErrorMsg('Please sign in with Google to confirm your order.');
          setSubmitting(false);
          return;
        }
      }

      let finalPaymentStatus: PaymentStatus = 'Pending';
      let gateway: 'Razorpay' | 'RazorpayTestMode' | 'COD' = 'COD';
      let gatewayOrderId = '';
      let gatewayPaymentId = '';

      if (paymentMethod === 'COD') {
        finalPaymentStatus = 'Pending';
        gateway = 'COD';
      } else {
        const createRes = await fetch('/api/payments/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amountInRupees: grandTotal,
            currency: 'INR',
            receipt: `cc_${Date.now()}`,
          }),
        });
        const createData = (await createRes.json()) as {
          mode?: 'razorpay' | 'test_mode';
          keyId?: string;
          orderId?: string;
          amountPaise?: number;
          error?: string;
        };
        if (!createRes.ok || !createData.orderId) {
          throw new Error(createData.error || 'Payment initialization failed.');
        }

        if (createData.mode === 'test_mode') {
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'test_mode',
              razorpay_order_id: createData.orderId,
            }),
          });
          const verifyData = (await verifyRes.json()) as {
            verified?: boolean;
            paymentStatus?: PaymentStatus;
            gatewayOrderId?: string;
            gatewayPaymentId?: string;
            error?: string;
          };
          if (!verifyRes.ok || !verifyData.verified) {
            throw new Error(verifyData.error || 'Test mode payment check failed.');
          }
          finalPaymentStatus = verifyData.paymentStatus || 'TestPaid';
          gateway = 'RazorpayTestMode';
          gatewayOrderId = verifyData.gatewayOrderId || createData.orderId;
          gatewayPaymentId = verifyData.gatewayPaymentId || '';
        } else {
          // Live Razorpay Checkout SDK verification
          const sdkLoaded = await loadRazorpayScript();
          if (!sdkLoaded || !window.Razorpay || !createData.keyId) {
            throw new Error('Unable to load Razorpay Checkout SDK. Please retry or select COD.');
          }

          const verifiedPayment = await new Promise<{
            paymentStatus: PaymentStatus;
            gatewayOrderId: string;
            gatewayPaymentId: string;
          }>((resolve, reject) => {
            const rzp = new window.Razorpay!({
              key: createData.keyId,
              amount: createData.amountPaise || grandTotal * 100,
              currency: 'INR',
              name: settings.companyName,
              description: `Order Payment (${totalUnits} units)`,
              order_id: createData.orderId,
              prefill: {
                name: customerName.trim(),
                email: (email || currentUser?.email || '').trim(),
                contact: phone.trim(),
              },
              theme: { color: '#071D49' },
              modal: {
                ondismiss: () => reject(new Error('Razorpay checkout window was closed.')),
              },
              handler: async (response: RazorpayHandlerResponse) => {
                try {
                  const vRes = await fetch('/api/payments/verify', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      mode: 'razorpay',
                      razorpay_order_id: response.razorpay_order_id,
                      razorpay_payment_id: response.razorpay_payment_id,
                      razorpay_signature: response.razorpay_signature,
                    }),
                  });
                  const vData = (await vRes.json()) as {
                    verified?: boolean;
                    paymentStatus?: PaymentStatus;
                    gatewayOrderId?: string;
                    gatewayPaymentId?: string;
                    error?: string;
                  };
                  if (!vRes.ok || !vData.verified) {
                    reject(new Error(vData.error || 'Payment signature verification failed.'));
                    return;
                  }
                  resolve({
                    paymentStatus: vData.paymentStatus || 'Paid',
                    gatewayOrderId: vData.gatewayOrderId || response.razorpay_order_id,
                    gatewayPaymentId: vData.gatewayPaymentId || response.razorpay_payment_id,
                  });
                } catch (err) {
                  reject(err);
                }
              },
            });

            rzp.on('payment.failed', (resp) => {
              reject(new Error(resp?.error?.description || 'Payment failed at gateway.'));
            });
            rzp.open();
          });

          finalPaymentStatus = verifiedPayment.paymentStatus;
          gateway = 'Razorpay';
          gatewayOrderId = verifiedPayment.gatewayOrderId;
          gatewayPaymentId = verifiedPayment.gatewayPaymentId;
        }
      }

      const order = await placeOrder({
        customerName: customerName.trim(),
        email: (email || currentUser.email || '').trim(),
        phone: phone.trim(),
        companyName: companyName.trim(),
        gstin: gstin.trim(),
        shippingAddress: {
          line1: line1.trim(),
          line2: line2.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
        },
        couponCode: appliedCouponCode,
        discountAmount,
        shippingFee,
        gstAmount,
        subtotal,
        totalAmount: grandTotal,
        paymentMethod:
          gateway === 'RazorpayTestMode' && paymentMethod !== 'COD'
            ? 'RazorpayTest'
            : paymentMethod,
        paymentStatus: finalPaymentStatus,
        gateway,
        gatewayOrderId,
        gatewayPaymentId,
      });

      setConfirmedOrder(order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedRfq) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#071D49]">
            Quotation Request Submitted — {confirmedRfq.id.toUpperCase()}
          </h1>
          <p className="mt-2 text-sm text-[#5B6B82]">
            Thank you, <strong className="text-[#071D49]">{confirmedRfq.customerName}</strong>.
            Our New Delhi B2B desk has received your item list and will dispatch an official 18%
            GST quotation within 4 business hours.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="rounded-lg bg-[#071D49] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0052CC]"
            >
              View RFQ in My Account
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-semibold text-[#071D49]"
            >
              Continue Browsing
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#071D49]">
            Order Confirmed — {confirmedOrder.orderNumber}
          </h1>
          <p className="mt-2 text-sm text-[#5B6B82]">
            Thank you, <strong className="text-[#071D49]">{confirmedOrder.customerName}</strong>.
            Your order is recorded with status <strong>{confirmedOrder.status}</strong> (Payment:{' '}
            <strong>{confirmedOrder.paymentStatus}</strong>).
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-[#F3F7FC] p-4 text-xs sm:grid-cols-2">
            <div>
              <p className="font-bold text-[#071D49]">Delivery Address</p>
              <p className="mt-1 text-[#17253D]">
                {confirmedOrder.shippingAddress.line1}, {confirmedOrder.shippingAddress.city},{' '}
                {confirmedOrder.shippingAddress.state} - {confirmedOrder.shippingAddress.pincode}
              </p>
            </div>
            <div>
              <p className="font-bold text-[#071D49]">Total Amount (Incl. GST)</p>
              <p className="mt-1 font-mono text-lg font-bold text-[#0052CC]">
                {formatINR(confirmedOrder.totalAmount)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => downloadInvoiceFile(confirmedOrder, settings)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0052CC] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#003D99]"
            >
              <Download className="h-4 w-4" />
              <span>Download GST Invoice</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-bold text-[#071D49] hover:border-[#071D49]"
            >
              Track Order in My Account
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-[#5B6B82] hover:text-[#071D49]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-extrabold text-[#071D49]">Your Cart is Empty</h1>
        <p className="mt-2 text-sm text-[#5B6B82]">
          Add office chairs, steel almirahs, lockers, or file cabinets before checking out.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="mt-6 rounded-lg bg-[#0052CC] px-6 py-3 text-sm font-bold text-white hover:bg-[#003D99]"
        >
          Browse Furniture Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#F3F7FC] py-10 text-[#17253D]">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#071D49] sm:text-3xl">
              {checkoutType === 'rfq' ? 'Request Bulk Quotation (RFQ)' : 'Secure Checkout'}
            </h1>
            <p className="text-xs text-[#5B6B82]">
              {checkoutType === 'rfq'
                ? 'Submit your cart list for custom sizes, B2B pricing & GST proforma invoice'
                : 'Complete your order with compliant 18% GST tax invoicing'}
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            <button
              type="button"
              disabled={hasQuoteItems}
              onClick={() => setCheckoutType('direct')}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors disabled:opacity-45 ${
                checkoutType === 'direct'
                  ? 'bg-[#071D49] text-white'
                  : 'text-[#5B6B82] hover:text-[#071D49]'
              }`}
            >
              Direct Purchase
            </button>
            <button
              type="button"
              onClick={() => setCheckoutType('rfq')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                checkoutType === 'rfq'
                  ? 'bg-[#0052CC] text-white'
                  : 'text-[#5B6B82] hover:text-[#071D49]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Request Bulk Quote (RFQ)</span>
            </button>
          </div>
        </div>

        {checkoutType === 'direct' && (
          <div className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold">
            {[
              [1, 'Customer'],
              [2, 'Address'],
              [3, 'Summary'],
              [4, 'Payment'],
            ].map(([n, label]) => {
              const num = Number(n) as 1 | 2 | 3 | 4;
              const active = step === num;
              const passed = step > num;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => num <= step && setStep(num)}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    active
                      ? 'bg-[#0052CC] text-white'
                      : passed
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'border border-slate-200 bg-white text-[#5B6B82]'
                  }`}
                >
                  {n}. {label}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8 lg:col-span-8">
            {checkoutType === 'rfq' ? (
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#071D49]">
                  Company &amp; Delivery Details for Formal B2B Quote
                </h2>
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold text-[#071D49]">Full Name *</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#071D49]">Phone Number *</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#071D49]">Work Email *</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#071D49]">Company / Organization</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#071D49]">City / State</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#071D49]">GSTIN (Optional)</label>
                    <input
                      type="text"
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      placeholder="07AAAAA0000A1Z5"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 font-mono text-sm focus:border-[#071D49] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-[#071D49]">
                      Custom Dimensions, RAL Color &amp; Installation Notes
                    </label>
                    <textarea
                      rows={3}
                      value={rfqNotes}
                      onChange={(e) => setRfqNotes(e.target.value)}
                      placeholder="Specify compartment count, custom rack dimensions, delivery floor, or target timeline..."
                      className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#071D49] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitRfqFromCheckout}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0052CC] px-6 py-3 text-sm font-bold text-white hover:bg-[#003D99] disabled:opacity-60"
                  >
                    <FileText className="h-4 w-4" />
                    <span>
                      {submitting ? 'Submitting Quote Request...' : 'Submit Quotation Request'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {step === 1 && (
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#071D49]">
                      Step 1: Customer Information
                    </h2>
                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-bold text-[#071D49]">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#071D49]">Phone Number *</label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98XXXXXXXX"
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#071D49]">Email Address *</label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#071D49]">
                          Company / Institution Name (Optional)
                        </label>
                        <input
                          type="text"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-xs font-bold text-[#071D49]">
                          Buyer GSTIN (Optional for 18% Input Tax Credit)
                        </label>
                        <input
                          type="text"
                          value={gstin}
                          onChange={(e) => setGstin(e.target.value.toUpperCase())}
                          placeholder="e.g. 07AAAAA0000A1Z5"
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 font-mono text-sm focus:border-[#071D49] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="mt-6 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (!customerName.trim() || !phone.trim() || !email.trim()) {
                            setErrorMsg('Please fill Name, Phone, and Email to continue.');
                            return;
                          }
                          setErrorMsg('');
                          setStep(2);
                        }}
                        className="rounded-lg bg-[#0052CC] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#003D99]"
                      >
                        Continue to Shipping Address →
                      </button>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#071D49]">
                      Step 2: Shipping &amp; Delivery Address
                    </h2>
                    {userProfile?.addresses && userProfile.addresses.length > 0 && (
                      <div className="mt-4">
                        <p className="text-xs font-bold text-[#5B6B82]">Saved Addresses</p>
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {userProfile.addresses.map((addr) => (
                            <button
                              key={addr.id}
                              type="button"
                              onClick={() => {
                                setLine1(addr.line1);
                                setLine2(addr.line2 || '');
                                setCity(addr.city);
                                setStateName(addr.state);
                                setPincode(addr.pincode);
                              }}
                              className="rounded-lg border border-slate-200 p-3 text-left text-xs hover:border-[#0052CC]"
                            >
                              <p className="font-bold text-[#071D49]">{addr.label}</p>
                              <p className="text-[#5B6B82]">
                                {addr.line1}, {addr.city} - {addr.pincode}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="text-xs font-bold text-[#071D49]">
                          Street / Building / Plot No. *
                        </label>
                        <input
                          type="text"
                          value={line1}
                          onChange={(e) => setLine1(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-xs font-bold text-[#071D49]">
                          Area / Landmark (Optional)
                        </label>
                        <input
                          type="text"
                          value={line2}
                          onChange={(e) => setLine2(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#071D49]">City *</label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#071D49]">State *</label>
                        <input
                          type="text"
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#071D49] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#071D49]">6-Digit PIN *</label>
                        <input
                          type="text"
                          maxLength={6}
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 font-mono text-sm focus:border-[#071D49] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="mt-6 flex justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-bold text-[#071D49]"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            !line1.trim() ||
                            !city.trim() ||
                            !stateName.trim() ||
                            pincode.length < 6
                          ) {
                            setErrorMsg(
                              'Please complete your Street, City, State, and 6-digit PIN.'
                            );
                            return;
                          }
                          setErrorMsg('');
                          setStep(3);
                        }}
                        className="rounded-lg bg-[#0052CC] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#003D99]"
                      >
                        Review Order Summary →
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#071D49]">
                      Step 3: Order Summary &amp; Promo Coupon
                    </h2>
                    <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {cartItems.map((ci) => (
                        <div
                          key={`${ci.product.id}-${ci.selectedFinish}`}
                          className="flex items-center justify-between gap-4 p-3.5 text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={ci.product.image}
                              alt={ci.product.name}
                              referrerPolicy="no-referrer"
                              className="h-12 w-14 rounded-lg bg-[#F3F7FC] object-cover"
                            />
                            <div>
                              <p className="font-bold text-[#071D49]">{ci.product.name}</p>
                              <p className="text-[#5B6B82]">
                                {ci.selectedFinish} · Qty {ci.quantity} ×{' '}
                                {formatINR(ci.product.price)}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono font-bold text-[#071D49]">
                            {formatINR(ci.product.price * ci.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 rounded-xl border border-slate-200 bg-[#F3F7FC] p-4">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-[#071D49]">
                        <Tag className="h-3.5 w-3.5 text-[#0052CC]" />
                        <span>Apply Promo Coupon (e.g. WORKSPACE10, OFFICE2000)</span>
                      </p>
                      <div className="mt-2 flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="Enter coupon code"
                          className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs uppercase focus:border-[#071D49] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          className="h-9 rounded-lg bg-[#071D49] px-4 text-xs font-bold text-white hover:bg-[#0052CC]"
                        >
                          Apply
                        </button>
                      </div>
                      {couponFeedback && (
                        <p className="mt-1.5 text-xs font-semibold text-[#0052CC]">
                          {couponFeedback}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 flex justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-bold text-[#071D49]"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        className="rounded-lg bg-[#0052CC] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#003D99]"
                      >
                        Proceed to Payment →
                      </button>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#071D49]">
                      Step 4: Select Payment Method
                    </h2>

                    {gatewayMode === 'test_mode' && (
                      <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
                        <strong>Development Test Mode:</strong> Live Razorpay keys are not set in
                        server environment. Online test payments run via local development
                        verification.
                      </div>
                    )}

                    {gatewayMode === 'unconfigured' && (
                      <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
                        Online Razorpay checkout is pending merchant key activation. Please choose{' '}
                        <strong>Cash / NEFT on Delivery</strong> or switch to{' '}
                        <strong>Request Bulk Quote (RFQ)</strong> above.
                      </div>
                    )}

                    <div className="mt-4 space-y-2.5">
                      {(
                        [
                          ...(gatewayMode !== 'unconfigured'
                            ? ([
                                ['UPI', 'UPI (GPay, PhonePe, Paytm, BHIM)'],
                                ['Card', 'Credit / Debit Card (Visa, Mastercard, RuPay)'],
                                ['NetBanking', 'Corporate & Retail Net Banking'],
                              ] as [PaymentMethod, string][])
                            : []),
                          ...(settings.codEnabled
                            ? ([
                                ['COD', 'Cash / NEFT on Delivery (Verified Dispatch)'],
                              ] as [PaymentMethod, string][])
                            : []),
                        ] as [PaymentMethod, string][]
                      ).map(([val, label]) => (
                        <label
                          key={val}
                          className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 text-sm transition-colors ${
                            paymentMethod === val
                              ? 'border-[#0052CC] bg-[#0052CC]/5 font-bold text-[#071D49]'
                              : 'border-slate-200 text-[#17253D] hover:border-slate-300'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="payMethod"
                              checked={paymentMethod === val}
                              onChange={() => setPaymentMethod(val)}
                              className="accent-[#0052CC]"
                            />
                            <CreditCard className="h-4 w-4 text-[#0052CC]" />
                            <span>{label}</span>
                          </span>
                          <span className="font-mono text-xs text-[#5B6B82]">
                            {val === 'COD'
                              ? 'Pay at Doorstep'
                              : gatewayMode === 'test_mode'
                              ? 'Dev Test Mode'
                              : 'Razorpay'}
                          </span>
                        </label>
                      ))}
                    </div>

                    {!user && (
                      <div className="mt-4 rounded-xl border border-slate-200 bg-[#F3F7FC] p-3.5 text-xs text-[#071D49]">
                        Clicking confirm will prompt a quick <strong>Google Sign-In</strong> so
                        your order and GST invoice remain linked to your account.
                      </div>
                    )}

                    <div className="mt-6 flex justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-bold text-[#071D49]"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handlePlaceOrder}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0052CC] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#003D99] disabled:opacity-60"
                      >
                        <Lock className="h-4 w-4" />
                        <span>
                          {submitting
                            ? 'Processing Order...'
                            : `Confirm & Place Order (${formatINR(grandTotal)})`}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {errorMsg && (
              <p className="mt-4 rounded-lg bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {errorMsg}
              </p>
            )}
          </div>

          {/* Right Order Totals Sidebar */}
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-4">
            <h3 className="font-display text-base font-extrabold text-[#071D49]">
              {checkoutType === 'rfq' ? 'Estimated Project Total' : 'Price Breakdown'}
            </h3>
            <div className="mt-4 space-y-2.5 text-xs text-[#5B6B82]">
              <div className="flex justify-between">
                <span>Subtotal ({totalUnits} units)</span>
                <span className="font-mono font-bold text-[#071D49]">
                  {hasQuoteItems ? 'Quoted on Request' : formatINR(subtotal)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    Discount {appliedCouponCode ? `(${appliedCouponCode})` : '(Bulk Tier)'}
                  </span>
                  <span className="font-mono font-bold">-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="font-mono font-bold text-[#071D49]">
                  {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>GST ({settings.gstRatePercent}%)</span>
                <span className="font-mono font-bold text-[#071D49]">
                  {formatINR(gstAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-[#071D49]">
                <span>{checkoutType === 'rfq' ? 'Estimated Value' : 'Total Payable'}</span>
                <span className="font-mono text-[#0052CC]">
                  {hasQuoteItems ? 'Custom Quote' : formatINR(grandTotal)}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-[11px] text-[#5B6B82]">
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#0052CC]" />
                <span>18% GST Tax Invoice issued automatically</span>
              </p>
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#0052CC]" />
                <span>Free NCR delivery above {formatINR(settings.freeShippingThreshold)}</span>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
