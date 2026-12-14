import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CategoryId, PageRoute, Product } from '../types';

interface HeroSectionProps {
  onOpenProduct: (product: Product) => void;
  onSelectCategory: (catId: CategoryId) => void;
  onNavigate: (page: PageRoute, param?: string) => void;
}

export function HeroSection({
  onOpenProduct,
  onSelectCategory,
  onNavigate,
}: HeroSectionProps) {
  const { banners, products, settings } = useStore();
  const heroSlides = banners.filter((b) => b.placement === 'hero' && b.active);
  const slides = heroSlides.length > 0 ? heroSlides : banners.slice(0, 1);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const safeIndex = activeIndex % Math.max(1, slides.length);
  const activeSlide = slides[safeIndex];
  const spotlightProduct =
    products.find((p) => !p.deleted && p.id === activeSlide?.productId) ||
    products.find((p) => !p.deleted);

  if (!activeSlide) return null;

  const isFirstSlide = safeIndex === 0;
  const displayHeadline =
    isFirstSlide && settings.heroTitle ? settings.heroTitle : activeSlide.headline;
  const displaySubcopy =
    isFirstSlide && settings.heroSubtitle ? settings.heroSubtitle : activeSlide.subcopy;

  const handlePrimaryCta = () => {
    const cat = (activeSlide.categoryId || 'all') as CategoryId;
    onSelectCategory(cat);
    if (cat === 'all') {
      onNavigate('shop');
    } else {
      onNavigate('category', cat);
    }
  };

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative w-full overflow-hidden bg-[#071D49] text-white"
    >
      <div className="relative min-h-[540px] w-full lg:min-h-[650px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSlide.id}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <img
              src={activeSlide.image}
              alt={displayHeadline}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#071D49]/94 via-[#071D49]/72 to-[#0052CC]/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071D49]/85 via-transparent to-transparent" />
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 flex min-h-[540px] w-full flex-col justify-between px-4 pb-8 pt-14 sm:px-6 lg:min-h-[650px] lg:px-10 lg:pb-10 lg:pt-20 xl:px-14">
          <div className="my-auto max-w-3xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeSlide.id}-${safeIndex}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-[#F28C28] uppercase">
                  <span className="h-0.5 w-6 bg-[#F28C28]" />
                  <span>
                    {activeSlide.kicker ||
                      'CREATURE COMFORTS · Office Furniture & Industrial Storage'}
                  </span>
                </p>

                <h1
                  className="mt-4 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[4rem] lg:leading-[1.06]"
                  style={{ textWrap: 'balance' }}
                >
                  {displayHeadline}
                </h1>

                <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                  {displaySubcopy}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={handlePrimaryCta}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#F28C28] px-6 py-3.5 text-sm font-bold text-white shadow-md whitespace-nowrap shrink-0 transition-all hover:bg-[#D97716] hover:shadow-lg"
                  >
                    <span>{isFirstSlide ? 'Explore Products' : activeSlide.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('bulk-orders')}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm whitespace-nowrap shrink-0 transition-colors hover:bg-white hover:text-[#071D49]"
                  >
                    <FileText className="h-4 w-4 text-[#38BDF8]" />
                    <span>Request a Bulk Quote</span>
                  </button>

                  {spotlightProduct && (
                    <button
                      type="button"
                      onClick={() => onOpenProduct(spotlightProduct)}
                      className="hidden items-center gap-2 text-xs font-medium text-slate-200 underline-offset-4 hover:text-white hover:underline xl:inline-flex"
                    >
                      <span>Featured: {spotlightProduct.name}</span>
                      {!spotlightProduct.priceOnRequest && (
                        <span className="font-mono font-bold text-[#F28C28]">
                          {formatINR(spotlightProduct.price)}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Slide Navigation Strip */}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
            <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
              {slides.slice(0, 4).map((slide, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className="group text-left"
                  >
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                      <div
                        className={`h-full transition-all duration-500 ${
                          isActive
                            ? 'w-full bg-[#F28C28]'
                            : 'w-0 bg-white/70 group-hover:w-1/3'
                        }`}
                      />
                    </div>
                    <p
                      className={`mt-2 truncate text-xs font-semibold tracking-wide ${
                        isActive ? 'text-white' : 'text-slate-300/80 group-hover:text-white'
                      }`}
                    >
                      0{idx + 1}. {slide.ctaLabel}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)
                }
                aria-label="Previous slide"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:border-[#F28C28] hover:bg-[#F28C28]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
                aria-label="Next slide"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:border-[#F28C28] hover:bg-[#F28C28]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
