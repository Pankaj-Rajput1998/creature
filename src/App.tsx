import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Scale, X } from 'lucide-react';
import { useStore } from './context/StoreContext';
import { CategoryId, PageRoute, Product } from './types';
import { updateSeoMeta } from './utils/seo';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { ShopPage, SortOption } from './components/ShopPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { BulkOrdersPage } from './components/BulkOrdersPage';
import { CollectionsPage } from './components/CollectionsPage';
import { DealerEnquiryPage } from './components/DealerEnquiryPage';
import { AboutReviewsPage } from './components/AboutReviewsPage';
import { ContactTrackPage } from './components/ContactTrackPage';
import { CheckoutPage } from './components/CheckoutPage';
import { AccountPage } from './components/AccountPage';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { PolicyFaqPage } from './components/PolicyFaqPage';
import { Footer } from './components/Footer';
import { CompareModal } from './components/CompareModal';
import { QuoteCartDrawer } from './components/QuoteCartDrawer';
import { WhatsAppWidget } from './components/WhatsAppWidget';

const POLICY_PAGES = new Set<PageRoute>([
  'faq',
  'privacy-policy',
  'terms',
  'shipping-policy',
  'return-policy',
  'warranty-policy',
  'bulk-policy',
]);

function parseCurrentRoute(): {
  page: PageRoute;
  productId: string | null;
  categorySlug: CategoryId | null;
  accountTab: string | undefined;
} {
  // Support clean History API pathnames AND legacy #hash routes seamlessly
  const hash = window.location.hash.replace(/^#\/?/, '');
  const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const raw = pathname || hash;

  if (!raw || raw === 'home') {
    return { page: 'home', productId: null, categorySlug: null, accountTab: undefined };
  }
  if (raw === 'shop') {
    return { page: 'shop', productId: null, categorySlug: 'all', accountTab: undefined };
  }
  if (raw.startsWith('category/')) {
    const slug = raw.slice('category/'.length) as CategoryId;
    return { page: 'category', productId: null, categorySlug: slug || 'all', accountTab: undefined };
  }
  if (raw.startsWith('product/')) {
    const id = raw.slice('product/'.length);
    return { page: 'product', productId: id, categorySlug: null, accountTab: undefined };
  }
  if (raw === 'checkout') {
    return { page: 'checkout', productId: null, categorySlug: null, accountTab: undefined };
  }
  if (raw === 'account' || raw.startsWith('account/')) {
    const tab = raw.startsWith('account/') ? raw.slice('account/'.length) : undefined;
    return { page: 'account', productId: null, categorySlug: null, accountTab: tab };
  }
  if (raw === 'admin') {
    return { page: 'admin', productId: null, categorySlug: null, accountTab: undefined };
  }
  if (raw === 'collections') {
    return { page: 'collections', productId: null, categorySlug: null, accountTab: undefined };
  }
  if (raw === 'corporate-solutions') {
    return { page: 'corporate-solutions', productId: null, categorySlug: null, accountTab: undefined };
  }
  if (raw === 'dealer-enquiry') {
    return { page: 'dealer-enquiry', productId: null, categorySlug: null, accountTab: undefined };
  }
  if (raw === 'bulk-orders') {
    return { page: 'bulk-orders', productId: null, categorySlug: null, accountTab: undefined };
  }
  if (raw === 'about') {
    return { page: 'about', productId: null, categorySlug: null, accountTab: undefined };
  }
  if (raw === 'contact') {
    return { page: 'contact', productId: null, categorySlug: null, accountTab: undefined };
  }
  if (POLICY_PAGES.has(raw as PageRoute)) {
    return {
      page: raw as PageRoute,
      productId: null,
      categorySlug: null,
      accountTab: undefined,
    };
  }
  return { page: 'home', productId: null, categorySlug: null, accountTab: undefined };
}

function buildPath(page: PageRoute, param?: string): string {
  if (page === 'home') return '/';
  if (page === 'product' && param) return `/product/${param}`;
  if (page === 'category' && param) return `/category/${param}`;
  if (page === 'account') return param ? `/account/${param}` : '/account';
  return `/${page}`;
}

export default function App() {
  const { products, categories, settings, addToCart, loadPresetToCart } = useStore();

  const initialRoute = parseCurrentRoute();
  const [currentPage, setCurrentPage] = useState<PageRoute>(initialRoute.page);
  const [activeProductId, setActiveProductId] = useState<string>(
    initialRoute.productId || products[0]?.id || ''
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>(
    initialRoute.categorySlug || 'all'
  );
  const [accountTab, setAccountTab] = useState<string | undefined>(initialRoute.accountTab);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartToast, setCartToast] = useState<string | null>(null);

  useEffect(() => {
    const syncRoute = () => {
      const parsed = parseCurrentRoute();
      setCurrentPage(parsed.page);
      if (parsed.productId) {
        setActiveProductId(parsed.productId);
      }
      if (parsed.categorySlug) {
        setSelectedCategory(parsed.categorySlug);
      }
      setAccountTab(parsed.accountTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const activeProduct =
    products.find((p) => !p.deleted && p.id === activeProductId) ||
    products.find((p) => !p.deleted) ||
    products[0];

  useEffect(() => {
    const ogImg = settings.ogImage || activeProduct?.image;
    if (currentPage === 'product' && activeProduct) {
      updateSeoMeta({
        title: `${activeProduct.name} | ${settings.companyName}`,
        description: activeProduct.summary,
        canonicalPath: `/product/${activeProduct.id}`,
        ogImage: activeProduct.image,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: activeProduct.categoryLabel, path: `/category/${activeProduct.categoryId}` },
          { name: activeProduct.name, path: `/product/${activeProduct.id}` },
        ],
        product: activeProduct,
      });
    } else if (currentPage === 'category') {
      const cat = categories.find((c) => c.id === selectedCategory);
      updateSeoMeta({
        title: `${cat ? cat.name : 'All Products'} | ${settings.companyName}`,
        description:
          cat?.description ||
          'Browse office chairs, file cabinets, steel almirahs, storage lockers, workstations, and industrial racks.',
        canonicalPath: `/category/${selectedCategory}`,
        ogImage: cat?.bannerImage || ogImg,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Shop', path: '/shop' },
          { name: cat ? cat.name : 'Category', path: `/category/${selectedCategory}` },
        ],
      });
    } else if (currentPage === 'shop') {
      updateSeoMeta({
        title: `Shop Office Furniture & Storage Solutions | ${settings.companyName}`,
        description:
          'Explore factory-direct File Cabinets, Staff Lockers, Storage Racks, Office Almirahs, Ergonomic Chairs, and Laboratory Furniture.',
        canonicalPath: '/shop',
        ogImage: ogImg,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Shop', path: '/shop' },
        ],
      });
    } else if (currentPage === 'corporate-solutions' || currentPage === 'bulk-orders') {
      updateSeoMeta({
        title: `Bulk Orders & Corporate Furniture Solutions | ${settings.companyName}`,
        description:
          'Request factory-direct bulk pricing, custom sizes, and 18% GST quotations across India.',
        canonicalPath: `/${currentPage}`,
        ogImage: ogImg,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Bulk Orders & Solutions', path: `/${currentPage}` },
        ],
      });
    } else if (currentPage === 'about') {
      updateSeoMeta({
        title: `About Us & Verified Client Reviews | ${settings.companyName}`,
        description:
          'Learn about Creature Comforts India — New Delhi manufacturer of commercial office furniture and industrial metal storage since 2017.',
        canonicalPath: '/about',
        ogImage: ogImg,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'About Us', path: '/about' },
        ],
      });
    } else if (currentPage === 'contact') {
      updateSeoMeta({
        title: `Contact Us & Order Tracking | ${settings.companyName}`,
        description:
          'Reach our New Delhi manufacturing & sales desk for quotations, technical specs, and order tracking.',
        canonicalPath: '/contact',
        ogImage: ogImg,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ],
      });
    } else if (currentPage === 'checkout' || currentPage === 'account' || currentPage === 'admin') {
      updateSeoMeta({
        title: `${currentPage.charAt(0).toUpperCase() + currentPage.slice(1)} | ${settings.companyName}`,
        description: settings.seoDescription || settings.tagline,
        canonicalPath: `/${currentPage}`,
        ogImage: ogImg,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: currentPage, path: `/${currentPage}` },
        ],
      });
    } else {
      updateSeoMeta({
        title:
          settings.seoTitle ||
          `${settings.companyName} | Smart Spaces. Stronger Storage.`,
        description:
          settings.seoDescription ||
          'Office Furniture, Industrial Furniture, Metal Storage Solutions, Commercial Furniture and Laboratory Furniture across India.',
        canonicalPath: '/',
        ogImage: ogImg,
        breadcrumbs: [{ name: 'Home', path: '/' }],
      });
    }
  }, [
    currentPage,
    activeProduct,
    selectedCategory,
    categories,
    settings.companyName,
    settings.seoTitle,
    settings.seoDescription,
    settings.ogImage,
    settings.tagline,
  ]);

  const navigate = (page: PageRoute, param?: string) => {
    setCurrentPage(page);
    if (page === 'product' && param) {
      setActiveProductId(param);
    } else if (page === 'category' && param) {
      setSelectedCategory(param as CategoryId);
      setSearchQuery('');
    } else if (page === 'account') {
      setAccountTab(param);
    }

    const nextPath = buildPath(page, param);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProduct = (product: Product) => {
    navigate('product', product.id);
  };

  const handleSelectCategory = (catId: CategoryId, subQuery?: string) => {
    setSelectedCategory(catId);
    setSearchQuery(subQuery || '');
  };

  const showToast = (msg: string) => {
    setCartToast(msg);
    window.setTimeout(() => setCartToast(null), 2600);
  };

  const handleAddToCart = (
    product: Product,
    quantity: number = product.moq || 1,
    finish: string = product.finishes[0]?.name || 'Standard Finish'
  ) => {
    addToCart(product, quantity, finish);
    showToast(`Added ${quantity}× ${product.name} to Cart`);
  };

  const handleBuyNow = (product: Product, quantity: number, finish: string) => {
    addToCart(product, quantity, finish);
    navigate('checkout');
  };

  const handleLoadPresetToCart = (entries: { product: Product; quantity: number }[]) => {
    loadPresetToCart(entries);
    setCartOpen(true);
  };

  const handleToggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), productId];
      }
      return [...prev, productId];
    });
  };

  const comparedProducts = products.filter((p) => compareIds.includes(p.id));
  const isCatalogView = currentPage === 'shop' || currentPage === 'category';
  const isPolicyView = POLICY_PAGES.has(currentPage);

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F7FC] text-[#17253D]">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
        onSelectCategory={handleSelectCategory}
        onOpenProduct={handleOpenProduct}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentPage}-${currentPage === 'product' ? activeProductId : ''}-${
              currentPage === 'category' ? selectedCategory : ''
            }`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {currentPage === 'home' && (
              <HomePage
                compareIds={compareIds}
                onNavigate={navigate}
                onSelectCategory={handleSelectCategory}
                onOpenProduct={handleOpenProduct}
                onAddToCart={handleAddToCart}
                onToggleCompare={handleToggleCompare}
              />
            )}

            {isCatalogView && (
              <ShopPage
                selectedCategory={selectedCategory}
                searchQuery={searchQuery}
                sortBy={sortBy}
                compareIds={compareIds}
                onCategoryChange={(cat) => {
                  setSelectedCategory(cat);
                  if (cat === 'all') {
                    navigate('shop');
                  } else {
                    window.history.pushState({}, '', `/category/${cat}`);
                    setCurrentPage('category');
                  }
                }}
                onSearchChange={setSearchQuery}
                onSortChange={setSortBy}
                onNavigate={navigate}
                onOpenProduct={handleOpenProduct}
                onAddToCart={handleAddToCart}
                onToggleCompare={handleToggleCompare}
                onClearFilters={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setSortBy('featured');
                  navigate('shop');
                }}
              />
            )}

            {currentPage === 'product' && activeProduct && (
              <ProductDetailPage
                product={activeProduct}
                compareIds={compareIds}
                onNavigate={navigate}
                onSelectCategory={(cat) => {
                  handleSelectCategory(cat);
                  navigate('category', cat);
                }}
                onOpenProduct={handleOpenProduct}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onToggleCompare={handleToggleCompare}
              />
            )}

            {currentPage === 'checkout' && <CheckoutPage onNavigate={navigate} />}

            {currentPage === 'account' && (
              <AccountPage
                initialTab={accountTab}
                onNavigate={navigate}
                onOpenProduct={handleOpenProduct}
              />
            )}

            {currentPage === 'admin' && <AdminDashboardPage />}

            {currentPage === 'collections' && (
              <CollectionsPage
                onNavigate={navigate}
                onSelectCategory={handleSelectCategory}
                onOpenProduct={handleOpenProduct}
              />
            )}

            {(currentPage === 'bulk-orders' || currentPage === 'corporate-solutions') && (
              <BulkOrdersPage
                onNavigate={navigate}
                onLoadPresetToCart={handleLoadPresetToCart}
                onOpenProduct={handleOpenProduct}
                onAddToCart={(p) => handleAddToCart(p)}
              />
            )}

            {currentPage === 'dealer-enquiry' && <DealerEnquiryPage onNavigate={navigate} />}

            {currentPage === 'about' && <AboutReviewsPage onNavigate={navigate} />}

            {currentPage === 'contact' && <ContactTrackPage onNavigate={navigate} />}

            {isPolicyView && (
              <PolicyFaqPage
                page={
                  currentPage as
                    | 'faq'
                    | 'privacy-policy'
                    | 'terms'
                    | 'shipping-policy'
                    | 'return-policy'
                    | 'warranty-policy'
                    | 'bulk-policy'
                }
                onNavigate={navigate}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} onSelectCategory={handleSelectCategory} />

      <WhatsAppWidget />

      {/* Non-blocking Add-to-Cart Toast */}
      {cartToast && (
        <div className="fixed top-28 right-4 z-50 flex items-center gap-3 rounded-xl border border-[#F28C28]/40 bg-[#071D49] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F28C28]" />
          <span>{cartToast}</span>
          <button
            type="button"
            onClick={() => {
              setCartToast(null);
              setCartOpen(true);
            }}
            className="font-bold text-[#F28C28] hover:underline"
          >
            View Cart
          </button>
        </div>
      )}

      {/* Compare Bar */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-white/15 bg-[#071D49] px-4 py-2.5 text-white shadow-xl">
          <Scale className="h-4 w-4 shrink-0 text-[#F28C28]" />
          <span className="text-xs font-semibold whitespace-nowrap">
            {compareIds.length} / 3 selected for comparison
          </span>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="rounded-lg bg-[#F28C28] px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white hover:bg-[#D97716]"
          >
            Compare Specs
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            aria-label="Clear comparison"
            className="text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <CompareModal
        open={compareOpen}
        products={comparedProducts}
        onClose={() => setCompareOpen(false)}
        onRemove={handleToggleCompare}
        onAddToCart={(p) => handleAddToCart(p)}
      />

      <QuoteCartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onProceedCheckout={() => {
          setCartOpen(false);
          navigate('checkout');
        }}
        onGoBulkQuote={() => {
          setCartOpen(false);
          navigate('bulk-orders');
        }}
      />
    </div>
  );
}
