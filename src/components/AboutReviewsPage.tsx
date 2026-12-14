import { FormEvent, useState } from 'react';
import { Award, Building2, CheckCircle2, ChevronRight, ShieldCheck, Star } from 'lucide-react';
import { COMPANY_INFO } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { PageRoute } from '../types';

interface AboutReviewsPageProps {
  onNavigate: (page: PageRoute, param?: string) => void;
}

export function AboutReviewsPage({ onNavigate }: AboutReviewsPageProps) {
  const { user, signInWithGoogle, products, reviews, settings, submitReview } = useStore();

  const [starFilter, setStarFilter] = useState<number | 'all'>('all');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [author, setAuthor] = useState(user?.displayName || '');
  const [location, setLocation] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNote, setSubmittedNote] = useState('');

  const filteredReviews =
    starFilter === 'all' ? reviews : reviews.filter((r) => r.rating === starFilter);

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!author.trim() || !comment.trim()) return;
    const targetProduct =
      products.find((p) => p.id === selectedProductId) || products[0];

    setSubmitting(true);
    try {
      await submitReview({
        productId: targetProduct?.id || 'general',
        productName: targetProduct?.name || settings.companyName,
        author: author.trim(),
        location: location.trim() || 'India',
        rating,
        comment: comment.trim(),
      });
      setLocation('');
      setComment('');
      setRating(5);
      setShowReviewForm(false);
      setSubmittedNote('Thank you! Your verified buyer review is now published.');
      window.setTimeout(() => setSubmittedNote(''), 4000);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F3F7FC]">
      {/* Company Profile Band */}
      <section className="border-b border-[#E2E8F0] bg-white py-10 sm:py-14">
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
            <span className="font-medium text-slate-900">About &amp; Buyer Reviews</span>
          </nav>

          <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium text-[#0052CC]">Our Story &amp; Credentials</p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#071D49] sm:text-4xl">
                Manufacturing Durable Office Furniture &amp; Steel Storage in New Delhi
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Led by proprietor <strong className="text-[#071D49]">{COMPANY_INFO.owner}</strong>,{' '}
                {settings.companyName} operates from Daryaganj, New Delhi as a trusted manufacturer,
                supplier, and e-commerce store offering Office Chairs, Executive &amp; Ergonomic
                Seating, File Cabinets, Steel Almirahs, Storage Lockers, Office Tables, and
                commercial storage solutions across India.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F3F7FC] p-4">
                  <Building2 className="h-5 w-5 text-[#0052CC]" />
                  <p className="mt-2.5 text-xs text-slate-500">Legal Status</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#071D49]">
                    {COMPANY_INFO.legalStatus}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F3F7FC] p-4">
                  <ShieldCheck className="h-5 w-5 text-[#0052CC]" />
                  <p className="mt-2.5 text-xs text-slate-500">GSTIN Verified</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-[#071D49]">
                    {settings.gstin}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F3F7FC] p-4">
                  <Award className="h-5 w-5 text-[#0052CC]" />
                  <p className="mt-2.5 text-xs text-slate-500">Annual Turnover</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#071D49]">
                    {COMPANY_INFO.annualTurnover}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#071D49] p-7 text-white lg:col-span-5">
              <p className="text-xs font-medium text-[#7DD3FC]">Quality Standards</p>
              <h2 className="mt-2 font-display text-xl font-bold">
                Why Commercial Buyers Choose {settings.companyName}
              </h2>
              <ul className="mt-5 space-y-4 text-sm text-slate-300">
                <li>
                  <strong className="block text-white">7-Tank Anti-Rust Pre-Treatment</strong>
                  Every steel almirah, cabinet, and locker undergoes degreasing, phosphating, and
                  epoxy powder baking for zero flaking.
                </li>
                <li>
                  <strong className="block text-white">Verified Direct Manufacturer Pricing</strong>
                  No middleman markups—direct showroom pricing with transparent MOQs, GST billing,
                  and scheduled fleet delivery.
                </li>
                <li>
                  <strong className="block text-white">Custom Fabrication Capability</strong>
                  Tailored heights, multi-color locker doors, and institutional project
                  configurations.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Ratings & Reviews Band */}
      <section className="py-14">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium text-[#0052CC]">Buyer Feedback</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#071D49] sm:text-3xl">
                Ratings &amp; Verified Installations
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowReviewForm((prev) => !prev)}
              className="self-start rounded-lg bg-[#0052CC] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#003D99]"
            >
              {showReviewForm ? 'Cancel Review' : 'Write a Buyer Review'}
            </button>
          </div>

          {submittedNote && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{submittedNote}</span>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 gap-6 rounded-xl border border-[#E2E8F0] bg-white p-6 md:grid-cols-12">
            <div className="flex flex-col justify-center border-b border-[#E2E8F0] pb-5 md:col-span-3 md:border-r md:border-b-0 md:pr-6 md:pb-0">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-4xl font-bold tabular-nums text-[#071D49]">
                  {COMPANY_INFO.ratingAverage}
                </span>
                <span className="font-mono text-sm text-slate-500">/ 5</span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-amber-500">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-4 w-4 ${
                      n <= 4 ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-600">
                Reviewed by {COMPANY_INFO.totalReviews + reviews.length} commercial buyers
              </p>
            </div>

            <div className="space-y-2 md:col-span-5 md:px-4">
              {COMPANY_INFO.ratingBreakdown.map((row) => (
                <button
                  key={row.stars}
                  type="button"
                  onClick={() =>
                    setStarFilter((prev) => (prev === row.stars ? 'all' : row.stars))
                  }
                  className="flex w-full items-center gap-3 text-xs hover:opacity-80"
                >
                  <span className="w-8 text-left font-mono font-medium tabular-nums text-slate-700">
                    {row.stars}★
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#0052CC]"
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                  <span className="w-9 text-right font-mono tabular-nums text-slate-500">
                    {row.percent}%
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-3 border-t border-[#E2E8F0] pt-5 md:col-span-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
              <p className="text-xs font-semibold text-slate-800">Buyer Satisfaction Index</p>
              {COMPANY_INFO.satisfactionMetrics.map((m) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">{m.label}</span>
                    <span className="font-mono font-medium tabular-nums text-slate-900">
                      {m.percent}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#003D99]"
                      style={{ width: `${m.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {showReviewForm && (
            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 rounded-xl border border-[#E2E8F0] bg-white p-6"
            >
              <h3 className="font-display text-base font-semibold text-slate-900">
                Share Your Equipment Feedback
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="e.g., Rajesh Sharma"
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">City / State</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Gurugram, Haryana"
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Product Ordered</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Star Rating</label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                  >
                    {[5, 4, 3, 2, 1].map((s) => (
                      <option key={s} value={s}>
                        {s} Stars
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-xs font-medium text-slate-700">Review Notes *</label>
                <textarea
                  rows={2}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share build quality, finish, or delivery experience..."
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#0052CC] focus:outline-none"
                />
              </div>
              <div className="mt-4 flex justify-end">
                {!user ? (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="rounded-lg bg-[#0052CC] px-5 py-2 text-xs font-semibold text-white hover:bg-[#003D99]"
                  >
                    Sign In With Google to Publish
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-[#0052CC] px-5 py-2 text-xs font-semibold text-white hover:bg-[#003D99] disabled:opacity-60"
                  >
                    {submitting ? 'Publishing...' : 'Publish Review'}
                  </button>
                )}
              </div>
            </form>
          )}

          {starFilter !== 'all' && (
            <div className="mt-5 flex items-center justify-between text-xs text-slate-600">
              <span>Showing {starFilter}-star reviews</span>
              <button
                type="button"
                onClick={() => setStarFilter('all')}
                className="font-semibold text-[#0052CC] hover:underline"
              >
                Show All Ratings
              </button>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredReviews.map((rev) => (
              <article
                key={rev.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{rev.author}</p>
                      <p className="text-xs text-slate-500">
                        {rev.location} · {rev.date}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5 text-amber-500">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-3.5 w-3.5 ${
                            n <= rev.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-slate-200 text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-700">{rev.comment}</p>
                </div>

                <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  Purchased: <span className="font-medium text-slate-700">{rev.productName}</span>
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
