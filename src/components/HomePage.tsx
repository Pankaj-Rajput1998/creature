import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Factory,
  GraduationCap,
  HeartPulse,
  Landmark,
  Layers,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Star,
  Truck,
  Warehouse,
  Wrench,
} from 'lucide-react';
import { CLIENT_LOGOS, HOME_FAQS, STUDIO_IMAGES, formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CategoryId, PageRoute, Product } from '../types';
import { HeroSection } from './HeroSection';
import { ProductCard } from './ProductCard';

interface HomePageProps {
  compareIds: string[];
  onNavigate: (page: PageRoute, param?: string) => void;
  onSelectCategory: (catId: CategoryId) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product, qty?: number, finish?: string) => void;
  onToggleCompare: (productId: string) => void;
}

const CORE_12_CATEGORY_IDS: CategoryId[] = [
  'file-cabinets',
  'staff-lockers',
  'storage-lockers',
  'storage-racks',
  'office-almirah',
  'office-chairs',
  'office-tables',
  'modular-workstations',
  'laboratory-furniture',
  'hospital-furniture',
  'mobile-compactors',
  'industrial-storage-solutions',
];

const TRUST_CARDS = [
  {
    icon: ShieldCheck,
    title: 'Quality Assured',
    body: 'Prime 18–20 SWG CRCA steel with 7-tank anti-rust phosphating and BIFMA Class-4 seating hardware.',
  },
  {
    icon: Wrench,
    title: 'Custom Manufacturing',
    body: 'Tailored cabinet heights, locker door counts, ESD grounding specs, and custom RAL industrial finishes.',
  },
  {
    icon: Layers,
    title: 'Bulk Order Support',
    body: 'Dedicated B2B project desk, automatic 5%–12% tier savings, and compliant 18% GST tax invoicing.',
  },
  {
    icon: Truck,
    title: 'Pan India Delivery',
    body: 'Complimentary Delhi NCR delivery above ₹25,000 and insured commercial road freight across India.',
  },
];

const WHY_CHOOSE_PILLARS = [
  {
    index: '01',
    title: '7-Tank Epoxy Steel Engineering',
    body: 'Every almirah, locker, and filing cabinet passes through degreasing, derusting, and zinc phosphating before 70-micron powder curing.',
  },
  {
    index: '02',
    title: 'Precision Ergonomics & Testing',
    body: 'Breathable Korean mesh seating, precision ESD antistatic laboratory benches, and heavy-load telescopic channels.',
  },
  {
    index: '03',
    title: 'Factory-Direct Economics',
    body: 'Supplied directly from our New Delhi production line without middleman markups—ideal for turnkey project budgets.',
  },
  {
    index: '04',
    title: 'Verified GST & Tender Compliance',
    body: 'Full 18% GST Input Tax Credit documentation, GeM & corporate vendor onboarding support, and multi-year structural warranties.',
  },
];

const INDUSTRIES_SERVED = [
  {
    icon: Building2,
    name: 'Corporate',
    detail: 'Executive cabins, IT workstations, acoustic screens & boardroom suites.',
  },
  {
    icon: GraduationCap,
    name: 'Education',
    detail: 'Library glass almirahs, steel book racks, faculty & student lockers.',
  },
  {
    icon: HeartPulse,
    name: 'Healthcare',
    detail: 'Hygienic clinic reception counters, waiting seating & medical vaults.',
  },
  {
    icon: Factory,
    name: 'Manufacturing',
    detail: 'Factory staff changing lockers, ESD test benches & 100-key boxes.',
  },
  {
    icon: Landmark,
    name: 'Government',
    detail: 'Heavy-gauge 4-drawer filing cabinets, mobile compactors & almirahs.',
  },
  {
    icon: Warehouse,
    name: 'Warehousing',
    detail: 'Slotted angle racks, multi-tier shelving bays & pallet storage systems.',
  },
];

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="aspect-[4/3] w-full animate-pulse bg-slate-200" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200" />
        <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
        <div className="pt-2 flex gap-2">
          <div className="h-9 flex-1 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-9 flex-1 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export function HomePage({
  compareIds,
  onNavigate,
  onSelectCategory,
  onOpenProduct,
  onAddToCart,
  onToggleCompare,
}: HomePageProps) {
  const {
    user,
    signInWithGoogle,
    products,
    categories,
    banners,
    reviews,
    settings,
    storeLoading,
    cartItems,
    wishlistIds,
    toggleWishlist,
    subscribeNewsletter,
  } = useStore();

  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<
    'idle' | 'submitting' | 'done' | 'error'
  >('idle');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  const categorySliderRef = useRef<HTMLDivElement>(null);
  const [catSliderPaused, setCatSliderPaused] = useState(false);
  const [catSlideIndex, setCatSlideIndex] = useState(0);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active !== false),
    [categories]
  );

  const shopByCategories = useMemo(
    () =>
      CORE_12_CATEGORY_IDS.map((id) => activeCategories.find((c) => c.id === id)).filter(
        (c): c is NonNullable<typeof c> => Boolean(c)
      ),
    [activeCategories]
  );

  useEffect(() => {
    if (catSliderPaused || shopByCategories.length <= 5) return;
    const timer = window.setInterval(() => {
      const el = categorySliderRef.current;
      if (!el) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 8) return;
      if (el.scrollLeft + 12 >= maxScroll) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: Math.max(260, el.clientWidth * 0.55), behavior: 'smooth' });
      }
    }, 4500);
    return () => window.clearInterval(timer);
  }, [catSliderPaused, shopByCategories.length]);

  const scrollCategories = (dir: -1 | 1) => {
    const el = categorySliderRef.current;
    if (!el) return;
    const step = Math.max(280, el.clientWidth * 0.72);
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (dir === 1 && el.scrollLeft + 12 >= maxScroll) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    } else if (dir === -1 && el.scrollLeft <= 12) {
      el.scrollTo({ left: maxScroll, behavior: 'smooth' });
    } else {
      el.scrollBy({ left: dir * step, behavior: 'smooth' });
    }
  };

  const handleCategoryScroll = () => {
    const el = categorySliderRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setCatSlideIndex(0);
      return;
    }
    const ratio = el.scrollLeft / maxScroll;
    setCatSlideIndex(Math.min(2, Math.max(0, Math.round(ratio * 2))));
  };

  const activeProducts = useMemo(
    () => products.filter((p) => !p.deleted),
    [products]
  );

  const featuredProducts = useMemo(() => {
    const picked = activeProducts.filter((p) => p.featured);
    return (picked.length >= 6 ? picked : activeProducts).slice(0, 6);
  }, [activeProducts]);

  const bestSellingProducts = useMemo(() => {
    const picked = activeProducts.filter((p) => p.isBestSeller);
    return (picked.length >= 6 ? picked : activeProducts).slice(0, 6);
  }, [activeProducts]);

  const promoBanner = useMemo(
    () => banners.find((b) => b.placement === 'offer' && b.active),
    [banners]
  );

  const featuredReviews = useMemo(() => {
    const prioritized = reviews.filter((r) => r.featured !== false);
    return (prioritized.length > 0 ? prioritized : reviews).slice(0, 4);
  }, [reviews]);

  const handleJumpCategory = (catId: CategoryId) => {
    onSelectCategory(catId);
    if (catId === 'all') {
      onNavigate('shop');
    } else {
      onNavigate('category', catId);
    }
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = (newsletterEmail || user?.email || '').trim();
    if (!email || !email.includes('@')) {
      setNewsletterState('error');
      setNewsletterMsg('Please enter a valid work or personal email.');
      return;
    }
    setNewsletterState('submitting');
    try {
      if (!user) {
        const signedIn = await signInWithGoogle();
        if (!signedIn) {
          setNewsletterState('error');
          setNewsletterMsg('Sign-in was cancelled.');
          return;
        }
      }
      await subscribeNewsletter(email, 'homepage');
      setNewsletterState('done');
      setNewsletterMsg(
        'Subscribed. You will receive product catalogs, bulk price lists, and workspace guides.'
      );
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterState('error');
      setNewsletterMsg(err instanceof Error ? err.message : 'Subscription failed.');
    }
  };

  return (
    <div className="bg-[#F3F7FC] text-[#17253D]">
      {/* C. HERO SECTION */}
      <HeroSection
        onOpenProduct={onOpenProduct}
        onSelectCategory={onSelectCategory}
        onNavigate={onNavigate}
      />

      {/* D. TRUST SECTION */}
      <section className="relative z-10 -mt-6 px-4 sm:px-6 lg:px-10 xl:px-14">
        <div className="w-full">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST_CARDS.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F28C28]/12 text-[#F28C28]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#071D49]">
                      {card.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#5B6B82]">
                      {card.body}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. SHOP BY CATEGORY SLIDER (12 Image-Based Cards) */}
      <section
        onMouseEnter={() => setCatSliderPaused(true)}
        onMouseLeave={() => setCatSliderPaused(false)}
        className="py-14 lg:py-18"
      >
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-[#F28C28] uppercase">
                Complete Workspace Range
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[#071D49] sm:text-4xl">
                Shop By Category
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollCategories(-1)}
                  aria-label="Previous categories"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-[#071D49] shadow-2xs transition-colors hover:border-[#F28C28] hover:bg-[#F28C28] hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCategories(1)}
                  aria-label="Next categories"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-[#071D49] shadow-2xs transition-colors hover:border-[#F28C28] hover:bg-[#F28C28] hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleJumpCategory('all')}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#071D49] transition-colors hover:text-[#F28C28]"
              >
                <span>View All ({activeProducts.length} Products)</span>
                <ArrowRight className="h-4 w-4 text-[#F28C28]" />
              </button>
            </div>
          </div>

          <div
            ref={categorySliderRef}
            onScroll={handleCategoryScroll}
            className="no-scrollbar mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2"
          >
            {storeLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-[74%] shrink-0 snap-start overflow-hidden rounded-xl border border-slate-200 bg-white sm:w-[44%] md:w-[31%] lg:w-[calc((100%-64px)/5)] xl:w-[calc((100%-80px)/6)]"
                  >
                    <div className="aspect-[16/10] w-full animate-pulse bg-slate-200" />
                    <div className="space-y-2 p-4">
                      <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
                      <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                    </div>
                  </div>
                ))
              : shopByCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleJumpCategory(cat.id)}
                    className="group flex w-[74%] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#F28C28] hover:shadow-md sm:w-[44%] md:w-[31%] lg:w-[calc((100%-64px)/5)] xl:w-[calc((100%-80px)/6)]"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F3F7FC]">
                      <img
                        src={cat.bannerImage}
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-3.5">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#071D49] transition-colors group-hover:text-[#F28C28]">
                          {cat.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#5B6B82]">
                          {cat.description}
                        </p>
                      </div>
                      <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0052CC] transition-colors group-hover:text-[#F28C28]">
                        <span>Browse Collection</span>
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </button>
                ))}
          </div>

          {/* Slider Progress Dots */}
          {!storeLoading && shopByCategories.length > 0 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              {[0, 1, 2].map((dotIdx) => (
                <button
                  key={dotIdx}
                  type="button"
                  aria-label={`Category slide group ${dotIdx + 1}`}
                  onClick={() => {
                    const el = categorySliderRef.current;
                    if (!el) return;
                    const maxScroll = el.scrollWidth - el.clientWidth;
                    el.scrollTo({ left: (maxScroll * dotIdx) / 2, behavior: 'smooth' });
                  }}
                  className={`h-2 rounded-full transition-all ${
                    catSlideIndex === dotIdx
                      ? 'w-7 bg-[#F28C28]'
                      : 'w-2 bg-slate-300 hover:bg-[#0052CC]'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* F. FEATURED PRODUCTS */}
      <section className="border-y border-slate-200 bg-white py-14 lg:py-18">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-[#F28C28] uppercase">
                Engineered for Productivity
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[#071D49] sm:text-4xl">
                Featured Products
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleJumpCategory('all')}
              className="inline-flex items-center gap-2 self-start rounded-lg bg-[#071D49] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#F28C28] sm:self-auto"
            >
              <span>Shop All Products</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {storeLoading
              ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
              : featuredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    qtyInCart={cartItems
                      .filter((i) => i.product.id === product.id)
                      .reduce((s, i) => s + i.quantity, 0)}
                    isCompared={compareIds.includes(product.id)}
                    isSaved={wishlistIds.includes(product.id)}
                    onOpenProduct={onOpenProduct}
                    onAddToCart={onAddToCart}
                    onToggleCompare={onToggleCompare}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
          </div>
        </div>
      </section>

      {/* G. PROMOTIONAL BANNER */}
      <section className="bg-[#F3F7FC] py-12 lg:py-16">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="relative overflow-hidden rounded-2xl bg-[#071D49] text-white shadow-lg">
            <img
              src={promoBanner?.image || STUDIO_IMAGES.boardroom}
              alt="Transform Your Workspace With Smarter Storage"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-25"
            />
            <div className="relative z-10 grid grid-cols-1 items-center gap-8 px-6 py-12 sm:px-12 lg:grid-cols-12 lg:py-16">
              <div className="lg:col-span-8">
                <p className="text-xs font-bold tracking-[0.2em] text-[#F28C28] uppercase">
                  {promoBanner?.kicker || 'Commercial Fit-Outs · Volume Pricing'}
                </p>
                <h2
                  className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl"
                  style={{ textWrap: 'balance' }}
                >
                  {promoBanner?.headline || 'Transform Your Workspace With Smarter Storage.'}
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
                  {promoBanner?.subcopy ||
                    'Upgrade your corporate floor, laboratory, or archive bay with heavy-gauge CRCA systems. Enjoy 5%–12% automatic tier discounts and 18% GST tax invoicing.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 lg:col-span-4 lg:justify-end">
                <button
                  type="button"
                  onClick={() => handleJumpCategory('all')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#F28C28] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#D97716]"
                >
                  <span>{promoBanner?.ctaLabel || 'Explore Collection'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* H. BEST SELLING PRODUCTS */}
      <section className="border-b border-slate-200 bg-white py-14 lg:py-18">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-[#F28C28] uppercase">
                Most Ordered Across India
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[#071D49] sm:text-4xl">
                Best Selling Products
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleJumpCategory('all')}
              className="inline-flex items-center gap-2 self-start text-sm font-bold text-[#071D49] transition-colors hover:text-[#F28C28] sm:self-auto"
            >
              <span>Browse Full Range</span>
              <ArrowRight className="h-4 w-4 text-[#F28C28]" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {storeLoading
              ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
              : bestSellingProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    qtyInCart={cartItems
                      .filter((i) => i.product.id === product.id)
                      .reduce((s, i) => s + i.quantity, 0)}
                    isCompared={compareIds.includes(product.id)}
                    isSaved={wishlistIds.includes(product.id)}
                    onOpenProduct={onOpenProduct}
                    onAddToCart={onAddToCart}
                    onToggleCompare={onToggleCompare}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
          </div>
        </div>
      </section>

      {/* I. WHY CHOOSE CREATURE COMFORTS? */}
      <section className="py-16 lg:py-20">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-bold tracking-[0.18em] text-[#F28C28] uppercase">
                Indian Commercial Manufacturing
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#071D49] sm:text-4xl">
                Why Choose Creature Comforts?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#5B6B82] sm:text-base">
                {settings.whyChooseIntro}
              </p>

              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {WHY_CHOOSE_PILLARS.map((pillar) => (
                  <div
                    key={pillar.index}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
                  >
                    <span className="font-mono text-xs font-bold text-[#F28C28]">
                      {pillar.index}
                    </span>
                    <h3 className="mt-1.5 font-display text-sm font-bold text-[#071D49]">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5B6B82]">
                      {pillar.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-7 overflow-hidden rounded-2xl bg-white shadow-sm">
                  <img
                    src={STUDIO_IMAGES.execDesk}
                    alt="Executive Office Desk Suite"
                    referrerPolicy="no-referrer"
                    className="h-80 w-full object-cover sm:h-[420px]"
                  />
                </div>
                <div className="col-span-5 flex flex-col gap-4">
                  <div className="flex-1 overflow-hidden rounded-2xl bg-white shadow-sm">
                    <img
                      src={STUDIO_IMAGES.heroEsd}
                      alt="Laboratory ESD Workstation"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 overflow-hidden rounded-2xl bg-white shadow-sm">
                    <img
                      src={STUDIO_IMAGES.fileCabinets}
                      alt="Steel File Cabinets"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* J. INDUSTRIES WE SERVE */}
      <section className="border-y border-slate-200 bg-white py-16 lg:py-20">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[0.18em] text-[#F28C28] uppercase">
              Trusted Across Sectors
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[#071D49] sm:text-4xl">
              Industries We Serve
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-[#5B6B82]">
              Engineered for high-traffic corporate offices, educational campuses, accredited
              healthcare facilities, factories, and public sector institutions.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {INDUSTRIES_SERVED.map((ind) => {
              const Icon = ind.icon;
              return (
                <div
                  key={ind.name}
                  className="flex items-start gap-4 rounded-xl border border-slate-200 bg-[#F3F7FC]/70 p-6 transition-all hover:border-[#F28C28] hover:bg-white hover:shadow-sm"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#071D49] text-[#F28C28]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#071D49]">
                      {ind.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5B6B82]">
                      {ind.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* K. CUSTOMIZATION / BULK ORDERS SECTION */}
      <section className="bg-[#071D49] py-16 text-white lg:py-20">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#F28C28]/35 bg-[#F28C28]/15 px-3 py-1 text-xs font-bold tracking-wider text-[#F28C28] uppercase">
                <PackageCheck className="h-3.5 w-3.5" />
                B2B &amp; Custom Manufacturing Desk
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Need Custom Dimensions, Locker Configurations, or Bulk Pricing?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                Submit a project requirement with your room schedule, locker compartment count,
                or custom RAL powder-coat shade. Receive factory-direct quotations with 18% GST
                billing ({settings.gstin}) and complimentary Delhi NCR delivery above{' '}
                {formatINR(settings.freeShippingThreshold)}.
              </p>

              <div className="mt-7 flex flex-wrap gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('bulk-orders')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#F28C28] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#D97716]"
                >
                  <span>Request Bulk Quote &amp; Estimator</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
                    'Hello Creature Comforts, we would like to discuss a bulk / custom office furniture quotation.'
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-[#071D49]"
                >
                  <MessageCircle className="h-4 w-4 text-[#F28C28]" />
                  <span>WhatsApp Project Desk</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              <div className="rounded-xl border border-white/15 bg-white/5 p-5">
                <p className="font-mono text-2xl font-bold text-[#F28C28]">5% – 12%</p>
                <p className="mt-1 text-xs font-semibold text-white">Automatic Bulk Tiers</p>
                <p className="mt-1 text-[11px] text-slate-300">
                  Instant volume discounts on 5+, 10+, and 25+ units.
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/5 p-5">
                <p className="font-mono text-2xl font-bold text-[#38BDF8]">16–20 SWG</p>
                <p className="mt-1 text-xs font-semibold text-white">CRCA Steel Gauge</p>
                <p className="mt-1 text-[11px] text-slate-300">
                  Engineered for heavy industrial &amp; archival loads.
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/5 p-5">
                <p className="font-mono text-2xl font-bold text-[#38BDF8]">18% GST</p>
                <p className="mt-1 text-xs font-semibold text-white">Full ITC Billing</p>
                <p className="mt-1 text-[11px] text-slate-300">
                  Downloadable tax invoice on every B2B order.
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/5 p-5">
                <p className="font-mono text-2xl font-bold text-[#F28C28]">4 Hours</p>
                <p className="mt-1 text-xs font-semibold text-white">RFQ Turnaround</p>
                <p className="mt-1 text-[11px] text-slate-300">
                  Fast formal PDF quote from New Delhi factory desk.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* L. CUSTOMER TESTIMONIALS */}
      <section className="border-b border-slate-200 bg-white py-16 lg:py-20">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-[#F28C28] uppercase">
                Verified Buyer Feedback
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[#071D49] sm:text-4xl">
                Customer Testimonials
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="text-sm font-bold text-[#071D49] transition-colors hover:text-[#F28C28]"
            >
              Read All Reviews ({reviews.length}) →
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {featuredReviews.map((rev) => (
              <blockquote
                key={rev.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F3F7FC]/60 p-6 shadow-2xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="h-4 w-4 fill-[#F28C28] text-[#F28C28]"
                        />
                      ))}
                    </div>
                    {rev.verifiedBuyer && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                        <Award className="h-3 w-3" />
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#17253D]">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>
                <footer className="mt-5 border-t border-slate-200 pt-3">
                  <p className="font-display text-xs font-bold text-[#071D49]">
                    {rev.author}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5B6B82]">
                    {rev.location} · {rev.productName}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>

          {/* Client Trust Strip */}
          <div className="mt-12 border-t border-slate-200 pt-8">
            <p className="text-center text-[11px] font-bold tracking-[0.18em] text-[#5B6B82] uppercase">
              Installed Across Workspaces, Educational Institutions &amp; Industrial Facilities
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {CLIENT_LOGOS.map((client) => (
                <div
                  key={client.name}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-center"
                >
                  <p className="font-display text-xs font-bold text-[#071D49]">
                    {client.name}
                  </p>
                  <p className="mt-1 text-[11px] text-[#5B6B82]">{client.city}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* M. FAQ ACCORDION & N. NEWSLETTER SUBSCRIPTION */}
      <section className="py-16 lg:py-20">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* M. FAQ Accordion */}
            <div className="lg:col-span-7">
              <p className="text-xs font-bold tracking-[0.18em] text-[#F28C28] uppercase">
                Answers Before You Order
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[#071D49]">
                Frequently Asked Questions
              </h2>
              <div className="mt-6 space-y-3">
                {HOME_FAQS.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={faq.q}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#071D49] transition-colors hover:text-[#F28C28]"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180 text-[#F28C28]' : 'text-[#5B6B82]'
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-[#5B6B82]">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* N. Newsletter Subscription */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <p className="text-xs font-bold tracking-[0.18em] text-[#F28C28] uppercase">
                  Product Catalog &amp; Offers
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-[#071D49] sm:text-3xl">
                  Subscribe for Corporate Pricing &amp; New Launches
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#5B6B82]">
                  Receive downloadable product catalogs, bulk institutional price updates, and new
                  industrial storage releases straight to your inbox.
                </p>

                <form onSubmit={handleNewsletterSubmit} className="mt-6 space-y-3">
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      type="email"
                      value={newsletterEmail || user?.email || ''}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your work email"
                      className="h-11 flex-1 rounded-lg border border-slate-300 bg-[#F3F7FC] px-3.5 text-sm text-[#17253D] focus:border-[#071D49] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={newsletterState === 'submitting'}
                      className="h-11 rounded-lg bg-[#F28C28] px-6 text-xs font-bold tracking-wider text-white uppercase whitespace-nowrap transition-colors hover:bg-[#D97716] disabled:opacity-60"
                    >
                      {newsletterState === 'submitting' ? 'Saving...' : 'Subscribe'}
                    </button>
                  </div>
                  {newsletterMsg && (
                    <p
                      className={`flex items-center gap-1.5 text-xs ${
                        newsletterState === 'done' ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {newsletterState === 'done' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      <span>{newsletterMsg}</span>
                    </p>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
