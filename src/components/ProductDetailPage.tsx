import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  FileText,
  Heart,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  Scale,
  ShieldCheck,
  Star,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  DELIVERY_PIN_ESTIMATES,
  formatINR,
  getDiscountPercent,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CategoryId, PageRoute, Product } from '../types';
import { ProductCard } from './ProductCard';

interface ProductDetailPageProps {
  product: Product;
  compareIds: string[];
  onNavigate: (page: PageRoute, param?: string) => void;
  onSelectCategory: (catId: CategoryId) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product, qty?: number, finish?: string) => void;
  onBuyNow: (product: Product, qty: number, finish: string) => void;
  onToggleCompare: (productId: string) => void;
}

export function ProductDetailPage({
  product,
  compareIds,
  onNavigate,
  onSelectCategory,
  onOpenProduct,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
}: ProductDetailPageProps) {
  const {
    user,
    signInWithGoogle,
    products,
    reviews,
    settings,
    cartItems,
    wishlistIds,
    recentlyViewedIds,
    recordViewedProduct,
    toggleWishlist,
    submitReview,
  } = useStore();

  const gallery =
    product.galleryImages && product.galleryImages.length > 0
      ? product.galleryImages
      : [product.image];

  const availableSizes =
    product.availableSizes && product.availableSizes.length > 0
      ? product.availableSizes
      : [product.specs.dimensions];

  const [activeImage, setActiveImage] = useState(gallery[0]);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedFinish, setSelectedFinish] = useState(
    product.finishes[0]?.name || 'Standard Finish'
  );
  const [selectedSize, setSelectedSize] = useState(availableSizes[0]);
  const [qty, setQty] = useState(product.moq || 1);

  const [pinCode, setPinCode] = useState('110002');
  const [pinResult, setPinResult] = useState<{
    region: string;
    days: string;
    feeNote: string;
  } | null>(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewLocation, setReviewLocation] = useState('New Delhi');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewStatus, setReviewStatus] = useState<'idle' | 'saving' | 'done' | 'error'>(
    'idle'
  );
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    setActiveImage(gallery[0]);
    setSelectedFinish(product.finishes[0]?.name || 'Standard Finish');
    setSelectedSize(
      product.availableSizes && product.availableSizes.length > 0
        ? product.availableSizes[0]
        : product.specs.dimensions
    );
    setQty(product.moq || 1);
    recordViewedProduct(product.id);
  }, [product.id]);

  const discountPct = getDiscountPercent(product.price, product.originalPrice);
  const isSaved = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);

  const variantLabel =
    product.availableSizes && product.availableSizes.length > 1
      ? `${selectedFinish} (${selectedSize})`
      : selectedFinish;

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const relatedProducts = products
    .filter((p) => !p.deleted && p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 3);
  const fallbackRelated =
    relatedProducts.length > 0
      ? relatedProducts
      : products.filter((p) => !p.deleted && p.id !== product.id).slice(0, 3);

  const recentlyViewed = recentlyViewedIds
    .filter((id) => id !== product.id)
    .map((id) => products.find((p) => !p.deleted && p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 3);

  const handleCheckPin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setPinResult({
        region: 'Invalid PIN Code',
        days: 'Enter a valid 6-digit Indian PIN code',
        feeNote: '',
      });
      return;
    }
    const prefix = cleaned.slice(0, 3);
    const match = DELIVERY_PIN_ESTIMATES[prefix] || {
      region: `PIN ${cleaned} · Pan-India Zone`,
      days: '5–8 Business Days via Insured Road Freight',
      feeNote: `Free NCR dispatch above ${formatINR(settings.freeShippingThreshold)}`,
    };
    setPinResult(match);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewComment.trim().length < 5) {
      setReviewStatus('error');
      setReviewError('Please write at least a brief sentence about build quality or finish.');
      return;
    }
    setReviewStatus('saving');
    setReviewError('');
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
        if (!currentUser) {
          setReviewStatus('error');
          setReviewError('Sign-in was cancelled.');
          return;
        }
      }
      await submitReview({
        productId: product.id,
        productName: product.name,
        author: currentUser.displayName || 'Verified Customer',
        location: reviewLocation.trim() || 'India',
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewComment('');
      setReviewStatus('done');
    } catch (err) {
      setReviewStatus('error');
      setReviewError(err instanceof Error ? err.message : 'Unable to save review.');
    }
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const whatsappText = encodeURIComponent(
    `Hello Creature Comforts, I would like a quote/details for:\nProduct: ${product.name}\nSKU: ${product.sku}\nQty: ${qty}\nFinish: ${selectedFinish}\nSize: ${selectedSize}\nURL: ${currentUrl}`
  );

  return (
    <div className="bg-[#F3F7FC] pb-24 text-[#17253D] sm:pb-16">
      {/* Breadcrumb */}
      <div className="border-b border-slate-200 bg-white">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs text-[#5B6B82] sm:px-6 lg:px-10 xl:px-14">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#0052CC]"
            >
              Home
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => {
                onSelectCategory(product.categoryId);
                onNavigate('category', product.categoryId);
              }}
              className="hover:text-[#0052CC]"
            >
              {product.categoryLabel}
            </button>
            <span>/</span>
            <span className="font-semibold text-[#071D49]">{product.name}</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-1 font-bold text-[#071D49] hover:text-[#0052CC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Shop</span>
          </button>
        </div>
      </div>

      {/* Main Product Area */}
      <div className="w-full px-4 pt-8 sm:px-6 lg:px-10 xl:px-14">
        <div className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8 lg:grid-cols-12">
          {/* Left Gallery */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-[#F3F7FC]">
              <img
                src={activeImage}
                alt={product.name}
                referrerPolicy="no-referrer"
                onClick={() => setZoomOpen(true)}
                className={`h-full w-full cursor-zoom-in transition-transform duration-300 hover:scale-105 ${
                  activeImage.startsWith('/images/') ? 'bg-white object-contain p-6' : 'object-cover'
                }`}
              />
              {product.priceOnRequest ? (
                <span className="absolute left-3 top-3 rounded-md bg-[#071D49] px-3 py-1 text-xs font-bold text-white">
                  Custom Build / Quote
                </span>
              ) : (
                discountPct > 0 && (
                  <span className="absolute left-3 top-3 rounded-md bg-[#0052CC] px-2.5 py-1 font-mono text-xs font-bold text-white">
                    {discountPct}% OFF
                  </span>
                )
              )}
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Zoom image"
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-[#071D49]/90 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-[#0052CC]"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                <span>Zoom</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2.5">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`h-16 w-20 overflow-hidden rounded-lg border-2 bg-white transition-all ${
                    activeImage === imgUrl
                      ? 'border-[#0052CC] ring-2 ring-[#0052CC]/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} view ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right Purchase Details */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-[#0052CC]">
                  SKU: {product.sku} · {product.brand}
                </span>
                <span
                  className={`font-semibold ${
                    product.inStock && product.stock > 0 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {product.inStock && product.stock > 0
                    ? `In Stock (${product.stock} ready)`
                    : 'Made to Order'}
                </span>
              </div>

              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#071D49] sm:text-4xl">
                {product.name}
              </h1>

              <div className="mt-2 flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 font-mono font-bold text-[#071D49]">
                  <Star className="h-4 w-4 fill-[#0052CC] text-[#0052CC]" />
                  <span>{product.rating.toFixed(1)}</span>
                </span>
                <span className="text-[#5B6B82]">
                  {product.reviewCount + productReviews.length} customer reviews
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-[#5B6B82]">Warranty: {product.specs.warranty}</span>
              </div>

              {/* Price Block */}
              <div className="mt-5 rounded-xl border border-slate-200 bg-[#F3F7FC] p-4">
                {product.priceOnRequest ? (
                  <div>
                    <span className="font-display text-2xl font-extrabold text-[#071D49]">
                      Get Quote (Custom Engineered Pricing)
                    </span>
                    <p className="mt-1 text-xs text-[#5B6B82]">
                      Configured to floor dimensions, bay count, and load requirement · 18% GST Invoice
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="font-mono text-3xl font-bold tabular-nums text-[#071D49]">
                        {formatINR(product.price)}
                      </span>
                      {discountPct > 0 && (
                        <>
                          <span className="font-mono text-base tabular-nums text-slate-400 line-through">
                            {formatINR(product.originalPrice)}
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-700">
                            Save {formatINR(product.originalPrice - product.price)} ({discountPct}%)
                          </span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#5B6B82]">
                      Per {product.unit} · Exclusive of {settings.gstRatePercent}% GST (Input Tax
                      Credit Eligible)
                    </p>
                  </>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#17253D]">{product.summary}</p>

              {/* Highlights */}
              <ul className="mt-4 space-y-1.5">
                {product.highlights.map((hl) => (
                  <li key={hl} className="flex items-start gap-2 text-xs text-[#17253D]">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0052CC]" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>

              {/* Available Sizes Selector */}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#071D49]">
                  <Ruler className="h-3.5 w-3.5 text-[#0052CC]" />
                  <span>
                    Available Sizes: <span className="text-[#0052CC]">{selectedSize}</span>
                  </span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {availableSizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                        selectedSize === sz
                          ? 'border-[#071D49] bg-[#071D49] text-white'
                          : 'border-slate-200 bg-white text-[#17253D] hover:border-[#0052CC]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Finish Swatches */}
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="text-xs font-bold text-[#071D49]">
                  Finish Color: <span className="text-[#0052CC]">{selectedFinish}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.finishes.map((fin) => (
                    <button
                      key={fin.name}
                      type="button"
                      onClick={() => setSelectedFinish(fin.name)}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        selectedFinish === fin.name
                          ? 'border-[#0052CC] bg-[#0052CC]/10 text-[#071D49]'
                          : 'border-slate-200 text-[#17253D] hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-slate-300"
                        style={{ backgroundColor: fin.swatch }}
                      />
                      <span>{fin.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Qty & CTAs */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="inline-flex h-11 items-center rounded-lg border border-slate-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((prev) => Math.max(product.moq || 1, prev - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-full w-10 items-center justify-center text-[#17253D] hover:text-[#0052CC]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm font-bold text-[#071D49]">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((prev) => prev + 1)}
                    aria-label="Increase quantity"
                    className="flex h-full w-10 items-center justify-center text-[#17253D] hover:text-[#0052CC]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {product.priceOnRequest ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('bulk-orders')}
                    className="h-11 flex-1 rounded-lg bg-[#F28C28] px-5 text-xs font-bold text-white transition-colors hover:bg-[#D97716] sm:text-sm"
                  >
                    Request Formal Quote ({qty} Units)
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onAddToCart(product, qty, variantLabel)}
                      className="h-11 flex-1 rounded-lg bg-[#F28C28] px-5 text-xs font-bold text-white transition-colors hover:bg-[#D97716] sm:text-sm"
                    >
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => onBuyNow(product, qty, variantLabel)}
                      className="h-11 flex-1 rounded-lg bg-[#071D49] px-5 text-xs font-bold text-white transition-colors hover:bg-[#0052CC] sm:text-sm"
                    >
                      Buy Now
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border ${
                    isSaved
                      ? 'border-rose-300 bg-rose-50 text-rose-600'
                      : 'border-slate-300 text-[#17253D] hover:text-rose-600'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-600' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => onToggleCompare(product.id)}
                  aria-label="Toggle compare"
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border ${
                    isCompared
                      ? 'border-[#071D49] bg-[#071D49] text-white'
                      : 'border-slate-300 text-[#17253D] hover:border-[#071D49]'
                  }`}
                >
                  <Scale className="h-4 w-4" />
                </button>
              </div>

              {/* Bulk & WhatsApp Secondary Buttons */}
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => onNavigate('bulk-orders')}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#071D49] transition-colors hover:border-[#071D49]"
                >
                  <FileText className="h-4 w-4 text-[#0052CC]" />
                  <span>Request Bulk Corporate Quote</span>
                </button>
                <a
                  href={`https://wa.me/${settings.whatsappNumber}?text=${whatsappText}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-emerald-600/30 bg-emerald-50 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Enquiry</span>
                </a>
              </div>

              {/* Delivery PIN Code Checker */}
              <form
                onSubmit={handleCheckPin}
                className="mt-5 rounded-xl border border-slate-200 bg-[#F3F7FC] p-4"
              >
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#071D49]">
                  <MapPin className="h-3.5 w-3.5 text-[#0052CC]" />
                  <span>Check Delivery &amp; Pan-India Dispatch Time</span>
                </p>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="Enter 6-digit PIN (e.g. 110002)"
                    className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-[#071D49] focus:border-[#071D49] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-[#071D49] px-4 text-xs font-bold text-white hover:bg-[#0052CC]"
                  >
                    Check
                  </button>
                </div>
                {pinResult && (
                  <p className="mt-2 text-xs text-[#17253D]">
                    <strong>{pinResult.region}:</strong> {pinResult.days}
                    {pinResult.feeNote ? ` · ${pinResult.feeNote}` : ''}
                  </p>
                )}
              </form>
            </div>
          </div>
        </div>

        {/* Specifications + Reviews */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-5">
            <h2 className="font-display text-lg font-extrabold text-[#071D49]">
              Technical Specifications
            </h2>
            <dl className="mt-4 divide-y divide-slate-100 text-xs">
              {[
                ['Selected Dimensions', selectedSize],
                ['Primary Material', product.specs.material],
                ['Surface Finish', product.specs.finishType],
                ['Load Capacity', product.specs.loadCapacity],
                ['Locking Mechanism', product.specs.lockType],
                ['Approx. Weight', product.specs.weight || 'Commercial Heavy Gauge'],
                ['Dispatch Lead Time', product.specs.leadTime],
                ['Manufacturer Warranty', product.specs.warranty],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-[#5B6B82]">{k}</dt>
                  <dd className="text-right font-semibold text-[#071D49]">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#F3F7FC] p-3 text-xs text-[#17253D]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#0052CC]" />
              <span>Inspected to BIFMA / CRCA load standards at New Delhi QC workshop.</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-lg font-extrabold text-[#071D49]">
                Customer Reviews ({productReviews.length})
              </h2>
              <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-[#071D49]">
                <Star className="h-4 w-4 fill-[#0052CC] text-[#0052CC]" />
                {product.rating.toFixed(1)} / 5
              </span>
            </div>

            {productReviews.length === 0 ? (
              <p className="mt-4 text-xs text-[#5B6B82]">
                Be the first verified buyer to review {product.name}.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {productReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-slate-100 bg-[#F3F7FC] p-4"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#071D49]">
                        {rev.author} · <span className="font-normal text-[#5B6B82]">{rev.location}</span>
                      </span>
                      <span className="text-[#5B6B82]">{rev.date}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-[#0052CC] text-[#0052CC]" />
                      ))}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#17253D]">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 rounded-xl border border-slate-200 p-4"
            >
              <p className="text-xs font-bold text-[#071D49]">Write a Verified Review</p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="h-9 rounded-lg border border-slate-300 px-3 text-xs focus:border-[#071D49] focus:outline-none"
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Satisfactory</option>
                  <option value={2}>2 Stars — Needs Improvement</option>
                  <option value={1}>1 Star — Poor</option>
                </select>
                <input
                  type="text"
                  value={reviewLocation}
                  onChange={(e) => setReviewLocation(e.target.value)}
                  placeholder="City / State"
                  className="h-9 rounded-lg border border-slate-300 px-3 text-xs focus:border-[#071D49] focus:outline-none"
                />
              </div>
              <textarea
                rows={2}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share build quality, delivery speed, or installation feedback..."
                className="mt-3 w-full rounded-lg border border-slate-300 p-3 text-xs focus:border-[#071D49] focus:outline-none"
              />
              {reviewError && <p className="mt-1.5 text-xs text-rose-600">{reviewError}</p>}
              {reviewStatus === 'done' && (
                <p className="mt-1.5 text-xs text-emerald-700">
                  Thank you! Your review has been published.
                </p>
              )}
              <button
                type="submit"
                disabled={reviewStatus === 'saving'}
                className="mt-3 rounded-lg bg-[#071D49] px-4 py-2 text-xs font-bold text-white hover:bg-[#0052CC] disabled:opacity-60"
              >
                {reviewStatus === 'saving'
                  ? 'Submitting...'
                  : user
                  ? 'Submit Review'
                  : 'Sign In & Submit Review'}
              </button>
            </form>
          </div>
        </div>

        {/* Related Products */}
        <div className="mt-12">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold text-[#071D49]">Related Products</h2>
            <span className="inline-flex items-center gap-1 text-xs text-[#5B6B82]">
              <Truck className="h-3.5 w-3.5 text-[#0052CC]" />
              <span>Ships pan-India from New Delhi</span>
            </span>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {fallbackRelated.map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                qtyInCart={cartItems
                  .filter((i) => i.product.id === rel.id)
                  .reduce((s, i) => s + i.quantity, 0)}
                isCompared={compareIds.includes(rel.id)}
                isSaved={wishlistIds.includes(rel.id)}
                onOpenProduct={onOpenProduct}
                onAddToCart={onAddToCart}
                onToggleCompare={onToggleCompare}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        </div>

        {/* Recently Viewed Products */}
        {recentlyViewed.length > 0 && (
          <div className="mt-12">
            <h2 className="font-display text-xl font-extrabold text-[#071D49]">
              Recently Viewed Products
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {recentlyViewed.map((rv) => (
                <ProductCard
                  key={rv.id}
                  product={rv}
                  qtyInCart={cartItems
                    .filter((i) => i.product.id === rv.id)
                    .reduce((s, i) => s + i.quantity, 0)}
                  isCompared={compareIds.includes(rv.id)}
                  isSaved={wishlistIds.includes(rv.id)}
                  onOpenProduct={onOpenProduct}
                  onAddToCart={onAddToCart}
                  onToggleCompare={onToggleCompare}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Mobile Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-[#071D49]">{product.name}</p>
          <p className="font-mono text-sm font-bold text-[#F28C28]">
            {product.priceOnRequest ? 'Get Quote' : formatINR(product.price)}
          </p>
        </div>
        {product.priceOnRequest ? (
          <button
            type="button"
            onClick={() => onNavigate('bulk-orders')}
            className="shrink-0 rounded-lg bg-[#071D49] px-4 py-2 text-xs font-bold text-white"
          >
            Get Quote
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onAddToCart(product, qty, variantLabel)}
            className="shrink-0 rounded-lg bg-[#F28C28] px-4 py-2 text-xs font-bold text-white hover:bg-[#D97716]"
          >
            Add to Cart
          </button>
        )}
      </div>

      {/* Zoom Lightbox Modal */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071D49]/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom preview"
            className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={activeImage}
            alt={product.name}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[90vw] rounded-xl bg-white object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
