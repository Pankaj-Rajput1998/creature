import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Heart,
  KeyRound,
  LogOut,
  MailCheck,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { OrderRecord, OrderStatus, PageRoute, Product, SavedAddress } from '../types';
import { downloadInvoiceFile } from '../utils/invoice';

interface AccountPageProps {
  initialTab?: string;
  onNavigate: (page: PageRoute, param?: string) => void;
  onOpenProduct: (product: Product) => void;
}

const TIMELINE_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export function AccountPage({
  initialTab,
  onNavigate,
  onOpenProduct,
}: AccountPageProps) {
  const {
    user,
    userProfile,
    isAdmin,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    sendPasswordReset,
    changeUserPassword,
    resendVerificationEmail,
    refreshAuthVerification,
    signOutUser,
    authBusy,
    userOrders,
    userEnquiries,
    products,
    wishlistIds,
    settings,
    addToCart,
    toggleWishlist,
    updateUserProfile,
    requestOrderCancel,
  } = useStore();

  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');

  const [tab, setTab] = useState<'orders' | 'wishlist' | 'addresses' | 'profile' | 'enquiries'>(
    initialTab === 'wishlist' ? 'wishlist' : 'orders'
  );
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [gstin, setGstin] = useState('');
  const [profileSaved, setProfileSaved] = useState('');
  const [profileError, setProfileError] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwFeedback, setPwFeedback] = useState('');
  const [pwError, setPwError] = useState('');

  const [verifyNotice, setVerifyNotice] = useState('');

  const [addrLabel, setAddrLabel] = useState('Head Office');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('New Delhi');
  const [addrState, setAddrState] = useState('Delhi');
  const [addrPin, setAddrPin] = useState('');

  useEffect(() => {
    if (initialTab === 'wishlist') setTab('wishlist');
  }, [initialTab]);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
      setCompanyName(userProfile.companyName || '');
      setGstin(userProfile.gstin || '');
    }
  }, [userProfile]);

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    try {
      if (authMode === 'login') {
        await signInWithEmail(authEmail, authPassword);
      } else if (authMode === 'register') {
        if (!authName.trim() || authPassword.length < 6) {
          setAuthError('Please enter your full name and a password of at least 6 characters.');
          return;
        }
        await signUpWithEmail(authName, authEmail, authPassword);
        setAuthMessage(
          'Account created! A verification email has been sent—click the link in your inbox to enable orders & GST checkout.'
        );
      } else {
        await sendPasswordReset(authEmail);
        setAuthMessage(
          'Password reset link dispatched to your email address. Please check your inbox or spam folder.'
        );
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication request failed.');
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSaved('');
    try {
      await updateUserProfile({ displayName, phone, companyName, gstin });
      setProfileSaved('Profile & GST billing details saved.');
      window.setTimeout(() => setProfileSaved(''), 2500);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwFeedback('');
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    try {
      await changeUserPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPwFeedback('Your account password has been updated.');
    } catch (err) {
      setPwError(
        err instanceof Error
          ? err.message
          : 'Please sign out and sign in again recently before changing password.'
      );
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!addrLine1.trim() || !addrCity.trim() || !addrPin.trim()) return;
    const nextAddr: SavedAddress = {
      id: `addr_${Date.now()}`,
      label: addrLabel.trim() || 'Office',
      fullName: displayName || user?.displayName || 'Customer',
      phone: phone || '',
      line1: addrLine1.trim(),
      city: addrCity.trim(),
      state: addrState.trim(),
      pincode: addrPin.trim(),
    };
    const nextList = [...(userProfile?.addresses || []), nextAddr].slice(0, 10);
    await updateUserProfile({
      displayName: displayName || user?.displayName || 'Customer',
      addresses: nextList,
    });
    setAddrLine1('');
    setAddrPin('');
  };

  const handleDeleteAddress = async (addrId: string) => {
    const nextList = (userProfile?.addresses || []).filter((a) => a.id !== addrId);
    await updateUserProfile({
      displayName: displayName || user?.displayName || 'Customer',
      addresses: nextList,
    });
  };

  const handleConfirmCancel = async (e: FormEvent) => {
    e.preventDefault();
    if (!cancelOrderId) return;
    await requestOrderCancel(cancelOrderId, cancelReason || 'Customer requested cancellation');
    setCancelOrderId(null);
    setCancelReason('');
  };

  if (!user) {
    return (
      <div className="bg-[#F3F7FC] py-16">
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <div className="rounded-sm border border-[#E2E8F0] bg-white p-8 shadow-xs">
            <div className="text-center">
              <UserIcon className="mx-auto h-9 w-9 text-[#0052CC]" />
              <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0052CC]">
                Client Portal
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[#071D49]">
                {authMode === 'login'
                  ? 'Sign In to Your Account'
                  : authMode === 'register'
                  ? 'Create Client Account'
                  : 'Reset Account Password'}
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#5B6B82]">
                Track orders in real time, download 18% GST tax invoices, manage office delivery
                addresses, and sync your wishlist across devices.
              </p>
            </div>

            {/* Auth Mode Switcher */}
            <div className="mt-6 grid grid-cols-3 border-b border-[#E2E8F0] text-xs font-medium">
              {(
                [
                  ['login', 'Sign In'],
                  ['register', 'Register'],
                  ['reset', 'Forgot Password'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setAuthMode(mode);
                    setAuthError('');
                    setAuthMessage('');
                  }}
                  className={`border-b-2 py-2.5 transition-colors ${
                    authMode === mode
                      ? 'border-[#0052CC] font-semibold text-[#071D49]'
                      : 'border-transparent text-[#5B6B82] hover:text-[#071D49]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {authError && (
              <div className="mt-4 rounded-sm border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {authError}
              </div>
            )}
            {authMessage && (
              <div className="mt-4 rounded-sm border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                {authMessage}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4 text-left">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-[#17253D]">
                    Full Name / Contact Person *
                  </label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="e.g., Ananya Sharma"
                    className="mt-1 h-10 w-full rounded-sm border border-[#E2E8F0] bg-[#F3F7FC] px-3 text-sm focus:border-[#0052CC] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#17253D]">Email Address *</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@company.in"
                  className="mt-1 h-10 w-full rounded-sm border border-[#E2E8F0] bg-[#F3F7FC] px-3 text-sm focus:border-[#0052CC] focus:bg-white focus:outline-none"
                />
              </div>

              {authMode !== 'reset' && (
                <div>
                  <label className="block text-xs font-medium text-[#17253D]">Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="mt-1 h-10 w-full rounded-sm border border-[#E2E8F0] bg-[#F3F7FC] px-3 text-sm focus:border-[#0052CC] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="h-10 w-full rounded-sm bg-[#071D49] text-xs font-semibold text-white transition-colors hover:bg-[#0052CC] disabled:opacity-60"
              >
                {authBusy
                  ? 'Please wait...'
                  : authMode === 'login'
                  ? 'Sign In with Email'
                  : authMode === 'register'
                  ? 'Create Verified Account'
                  : 'Send Password Reset Link'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#5B6B82]">
              <div className="h-px flex-1 bg-[#E2E8F0]" />
              <span>or</span>
              <div className="h-px flex-1 bg-[#E2E8F0]" />
            </div>

            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-sm border border-[#0052CC] bg-[#0052CC] text-xs font-semibold text-white transition-colors hover:bg-[#003D99] disabled:opacity-60"
            >
              <span>Continue Instantly with Google</span>
            </button>

            {wishlistProducts.length > 0 && (
              <div className="mt-8 border-t border-[#E2E8F0] pt-6 text-left">
                <p className="text-xs font-semibold text-[#071D49]">
                  Saved Wishlist Items ({wishlistProducts.length})
                </p>
                <div className="mt-3 space-y-2">
                  {wishlistProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-sm border border-[#E2E8F0] bg-[#F3F7FC] p-2.5 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProduct(p)}
                        className="font-semibold text-[#071D49] hover:text-[#0052CC]"
                      >
                        {p.name}
                      </button>
                      <span className="font-mono font-bold text-[#0052CC]">
                        {formatINR(p.price)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F3F7FC] py-10">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
        {/* Email Verification Reminder Banner for Email/Password Registrations */}
        {!user.emailVerified && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-sm border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">Verify Your Email to Enable Cloud Sync &amp; Orders</p>
                <p className="mt-0.5 text-amber-800">
                  We sent a verification link to <strong>{user.email}</strong>. Click the link in
                  your inbox, then press Refresh Verification below.
                </p>
                {verifyNotice && <p className="mt-1 font-semibold text-[#0052CC]">{verifyNotice}</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await resendVerificationEmail();
                  setVerifyNotice('Verification email resent.');
                }}
                className="rounded-sm border border-amber-400 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100"
              >
                Resend Link
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await refreshAuthVerification();
                  setVerifyNotice(
                    ok
                      ? 'Email verified! Reloading cloud records...'
                      : 'Still awaiting verification click from your inbox.'
                  );
                }}
                className="inline-flex items-center gap-1 rounded-sm bg-[#071D49] px-3 py-1.5 font-semibold text-white hover:bg-[#0052CC]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>I Verified — Refresh</span>
              </button>
            </div>
          </div>
        )}

        {/* Account Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-[#E2E8F0] bg-white p-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0052CC]">
              Client Portal
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#071D49]">
              {userProfile?.displayName || user.displayName || 'Valued Client'}
            </h1>
            <p className="text-xs text-[#5B6B82]">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-1.5 rounded-sm bg-[#0052CC] px-4 py-2 text-xs font-semibold text-white hover:bg-[#003D99]"
              >
                <Shield className="h-4 w-4" />
                <span>Open Admin Dashboard</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-[#17253D] hover:border-rose-300 hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              ['orders', `My Orders (${userOrders.length})`],
              ['wishlist', `Wishlist (${wishlistProducts.length})`],
              ['addresses', `Addresses (${userProfile?.addresses?.length || 0})`],
              ['enquiries', `Bulk & Dealer Enquiries (${userEnquiries.length})`],
              ['profile', 'Profile, GSTIN & Security'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-sm px-4 py-2 text-xs font-semibold transition-colors ${
                tab === id
                  ? 'bg-[#071D49] text-white'
                  : 'border border-[#E2E8F0] bg-white text-[#17253D] hover:border-[#0052CC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Orders Tab */}
        {tab === 'orders' && (
          <div className="mt-6 space-y-4">
            {userOrders.length === 0 ? (
              <div className="rounded-sm border border-[#E2E8F0] bg-white p-10 text-center">
                <Package className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-3 font-display text-xl font-semibold text-[#071D49]">
                  No orders placed yet
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('shop')}
                  className="mt-4 rounded-sm bg-[#0052CC] px-5 py-2 text-xs font-semibold text-white hover:bg-[#003D99]"
                >
                  Explore Furniture Collection
                </button>
              </div>
            ) : (
              userOrders.map((ord) => {
                const stepIdx = TIMELINE_STEPS.indexOf(ord.status);
                const canCancel = ['Pending', 'Confirmed', 'Processing'].includes(ord.status);
                return (
                  <div
                    key={ord.id}
                    className="rounded-sm border border-[#E2E8F0] bg-white p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
                      <div>
                        <p className="font-mono text-sm font-bold text-[#0052CC]">
                          {ord.orderNumber}
                        </p>
                        <p className="text-xs text-[#5B6B82]">
                          Status: <strong className="text-[#071D49]">{ord.status}</strong> ·
                          Payment: <strong>{ord.paymentMethod}</strong> ({ord.paymentStatus})
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-[#071D49]">
                          {formatINR(ord.totalAmount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => downloadInvoiceFile(ord, settings)}
                          className="inline-flex items-center gap-1 rounded-sm border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-[#071D49] hover:border-[#0052CC] hover:text-[#0052CC]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Invoice</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedOrder(selectedOrder?.id === ord.id ? null : ord)
                          }
                          className="rounded-sm bg-[#071D49] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0052CC]"
                        >
                          {selectedOrder?.id === ord.id ? 'Hide Tracking' : 'Track Order'}
                        </button>
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => setCancelOrderId(ord.id)}
                            className="inline-flex items-center gap-1 rounded-sm border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-3">
                      {ord.items.map((it, idx) => (
                        <div
                          key={`${it.sku}-${idx}`}
                          className="rounded-sm bg-[#F3F7FC] px-3 py-2 text-xs border border-[#E2E8F0]"
                        >
                          <span className="font-semibold text-[#071D49]">{it.name}</span> ×{' '}
                          {it.quantity} ({it.finish})
                        </div>
                      ))}
                    </div>

                    {selectedOrder?.id === ord.id && (
                      <div className="mt-5 rounded-sm border border-[#E2E8F0] bg-[#F3F7FC] p-4">
                        <p className="text-xs font-bold text-[#071D49]">
                          Live Dispatch Timeline
                          {ord.trackingNumber ? ` · AWB / LR: ${ord.trackingNumber}` : ''}
                        </p>
                        {ord.trackingNote && (
                          <p className="mt-1 text-xs text-[#5B6B82]">{ord.trackingNote}</p>
                        )}
                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-6">
                          {TIMELINE_STEPS.map((st, idx) => {
                            const done = stepIdx >= idx;
                            return (
                              <div
                                key={st}
                                className={`rounded-sm border p-2 text-center text-[11px] font-semibold ${
                                  done
                                    ? 'border-[#0052CC] bg-[#0052CC] text-white'
                                    : 'border-[#E2E8F0] bg-white text-slate-400'
                                }`}
                              >
                                {st}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Wishlist Tab */}
        {tab === 'wishlist' && (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {wishlistProducts.length === 0 ? (
              <div className="col-span-full rounded-sm border border-[#E2E8F0] bg-white p-10 text-center">
                <Heart className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-3 font-display text-xl font-semibold text-[#071D49]">
                  No saved items in your wishlist
                </p>
              </div>
            ) : (
              wishlistProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-sm border border-[#E2E8F0] bg-white p-4"
                >
                  <div className="flex gap-3">
                    <img
                      src={p.image}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="h-20 w-24 rounded-sm object-cover bg-[#F3F7FC]"
                    />
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenProduct(p)}
                        className="text-left font-display text-base font-semibold text-[#071D49] hover:text-[#0052CC]"
                      >
                        {p.name}
                      </button>
                      <p className="mt-1 font-mono text-sm font-bold text-[#0052CC]">
                        {formatINR(p.price)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => addToCart(p, p.moq)}
                      className="flex-1 rounded-sm bg-[#0052CC] py-2 text-xs font-semibold text-white hover:bg-[#003D99]"
                    >
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(p.id)}
                      className="rounded-sm border border-[#E2E8F0] px-3 py-2 text-xs text-rose-600 hover:bg-rose-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Saved Addresses Tab */}
        {tab === 'addresses' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              {(userProfile?.addresses || []).length === 0 ? (
                <div className="rounded-sm border border-[#E2E8F0] bg-white p-8 text-center text-xs text-[#5B6B82]">
                  No saved delivery addresses yet. Add your office or factory address on the right.
                </div>
              ) : (
                (userProfile?.addresses || []).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-start justify-between rounded-sm border border-[#E2E8F0] bg-white p-5"
                  >
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-bold text-[#071D49]">
                        <MapPin className="h-4 w-4 text-[#0052CC]" />
                        <span>{a.label}</span>
                      </p>
                      <p className="mt-1 text-xs text-[#5B6B82]">
                        {a.line1}, {a.city}, {a.state} - {a.pincode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAddress(a.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddAddress}
              className="rounded-sm border border-[#E2E8F0] bg-white p-6 lg:col-span-5 space-y-3"
            >
              <h3 className="font-display text-lg font-semibold text-[#071D49]">
                Add Delivery Address
              </h3>
              <input
                type="text"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (e.g. Corporate Office)"
                className="h-10 w-full rounded-sm border border-[#E2E8F0] px-3 text-xs"
              />
              <input
                type="text"
                required
                value={addrLine1}
                onChange={(e) => setAddrLine1(e.target.value)}
                placeholder="Building / Plot / Street *"
                className="h-10 w-full rounded-sm border border-[#E2E8F0] px-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City *"
                  className="h-10 rounded-sm border border-[#E2E8F0] px-3 text-xs"
                />
                <input
                  type="text"
                  required
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  placeholder="State *"
                  className="h-10 rounded-sm border border-[#E2E8F0] px-3 text-xs"
                />
              </div>
              <input
                type="text"
                required
                maxLength={6}
                value={addrPin}
                onChange={(e) => setAddrPin(e.target.value)}
                placeholder="6-Digit PIN Code *"
                className="h-10 w-full rounded-sm border border-[#E2E8F0] px-3 font-mono text-xs"
              />
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-sm bg-[#0052CC] text-xs font-semibold text-white hover:bg-[#003D99]"
              >
                <Plus className="h-4 w-4" />
                <span>Save Address</span>
              </button>
            </form>
          </div>
        )}

        {/* Enquiries Tab */}
        {tab === 'enquiries' && (
          <div className="mt-6 space-y-3">
            {userEnquiries.length === 0 ? (
              <div className="rounded-sm border border-[#E2E8F0] bg-white p-10 text-center text-xs text-[#5B6B82]">
                No bulk quotations, dealer applications, or enquiries submitted yet.
              </div>
            ) : (
              userEnquiries.map((eq) => (
                <div
                  key={eq.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-[#E2E8F0] bg-white p-5 text-xs"
                >
                  <div>
                    <p className="font-mono font-bold text-[#0052CC]">{eq.id}</p>
                    <p className="mt-1 text-[#17253D]">{eq.notes}</p>
                  </div>
                  <span className="rounded-sm border border-[#E2E8F0] bg-[#F3F7FC] px-3 py-1 font-semibold text-[#071D49]">
                    {eq.status}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Profile & Security Tab */}
        {tab === 'profile' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleSaveProfile}
              className="space-y-4 rounded-sm border border-[#E2E8F0] bg-white p-6"
            >
              <h2 className="font-display text-xl font-semibold text-[#071D49]">
                Profile &amp; GST Billing Details
              </h2>
              <div>
                <label className="text-xs font-semibold text-[#17253D]">Full Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-[#E2E8F0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#17253D]">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-[#E2E8F0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#17253D]">Company / Institution</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-[#E2E8F0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#17253D]">GSTIN</label>
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  className="mt-1 h-10 w-full rounded-sm border border-[#E2E8F0] px-3 font-mono text-sm"
                />
              </div>
              {profileError && <p className="text-xs font-medium text-rose-600">{profileError}</p>}
              {profileSaved && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{profileSaved}</span>
                </p>
              )}
              <button
                type="submit"
                className="rounded-sm bg-[#0052CC] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#003D99]"
              >
                Save Profile Changes
              </button>
            </form>

            {/* Change Password Panel */}
            <form
              onSubmit={handleChangePassword}
              className="space-y-4 rounded-sm border border-[#E2E8F0] bg-white p-6 h-fit"
            >
              <div className="flex items-center gap-2 text-[#0052CC]">
                <KeyRound className="h-4 w-4" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                  Account Security
                </span>
              </div>
              <h2 className="font-display text-xl font-semibold text-[#071D49]">
                Change or Set Account Password
              </h2>
              <p className="text-xs leading-relaxed text-[#5B6B82]">
                Update your sign-in password anytime (minimum 6 characters). If you signed in with
                Google, setting a password also lets you sign in directly with your email.
              </p>
              <div>
                <label className="text-xs font-semibold text-[#17253D]">New Password</label>
                <input
                  type="password"
                  minLength={6}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-[#E2E8F0] px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#17253D]">Confirm New Password</label>
                <input
                  type="password"
                  minLength={6}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-[#E2E8F0] px-3 text-sm"
                />
              </div>
              {pwError && <p className="text-xs text-rose-600">{pwError}</p>}
              {pwFeedback && <p className="text-xs font-medium text-emerald-700">{pwFeedback}</p>}
              <button
                type="submit"
                className="rounded-sm bg-[#071D49] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0052CC]"
              >
                Update Password
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Cancel Request Modal */}
      {cancelOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#071D49]/70 p-4">
          <form
            onSubmit={handleConfirmCancel}
            className="w-full max-w-md rounded-sm bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-display text-xl font-semibold text-[#071D49]">
              Request Order Cancellation
            </h3>
            <p className="text-xs text-[#5B6B82]">
              Let our New Delhi dispatch desk know why you want to cancel this order.
            </p>
            <textarea
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation..."
              className="w-full rounded-sm border border-[#E2E8F0] p-3 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelOrderId(null)}
                className="rounded-sm border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-[#17253D]"
              >
                Keep Order
              </button>
              <button
                type="submit"
                className="rounded-sm bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Submit Cancellation Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
