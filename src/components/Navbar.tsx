import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Heart,
  Menu,
  Phone,
  Search,
  Shield,
  ShoppingCart,
  User as UserIcon,
  X,
} from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CategoryGroup, CategoryId, PageRoute, Product } from '../types';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute, param?: string) => void;
  onOpenCart: () => void;
  onSelectCategory: (catId: CategoryId, subQuery?: string) => void;
  onOpenProduct: (product: Product) => void;
}

const PARENT_GROUPS: CategoryGroup['parentGroup'][] = [
  'Storage & Filing',
  'Seating',
  'Tables & Desks',
  'Commercial Spaces',
];

export function Navbar({
  currentPage,
  onNavigate,
  onOpenCart,
  onSelectCategory,
  onOpenProduct,
}: NavbarProps) {
  const {
    user,
    isAdmin,
    signInWithGoogle,
    authBusy,
    products,
    categories,
    settings,
    cartItems,
    wishlistIds,
  } = useStore();

  const [megaOpen, setMegaOpen] = useState(false);
  const [activeParent, setActiveParent] =
    useState<CategoryGroup['parentGroup']>('Storage & Filing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showPromo, setShowPromo] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
        setSearchOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setMobileMenuOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const searchSuggestions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          !p.deleted &&
          (p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.categoryLabel.toLowerCase().includes(q) ||
            p.subCategory.toLowerCase().includes(q) ||
            p.summary.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [searchText, products]);

  const activeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.active !== false)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [categories]
  );

  const parentCategories = useMemo(
    () => activeCategories.filter((c) => c.parentGroup === activeParent),
    [activeCategories, activeParent]
  );

  const handleGoPage = (page: PageRoute, param?: string) => {
    setMegaOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    onNavigate(page, param);
  };

  const handlePickCategory = (catId: CategoryId, subQuery?: string) => {
    setMegaOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    onSelectCategory(catId, subQuery);
    if (catId === 'all') {
      onNavigate('shop');
    } else {
      onNavigate('category', catId);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    onSelectCategory('all', searchText.trim());
    onNavigate('shop');
  };

  const telHref = `tel:${settings.phone.replace(/[^+\d]/g, '')}`;

  return (
    <div ref={menuRef} className="sticky top-0 z-40">
      {/* A. Announcement Bar */}
      {showPromo && settings.announcementEnabled && (
        <div className="bg-[#071D49] px-4 py-2 text-xs text-slate-200 sm:px-6 lg:px-10 xl:px-14">
          <div className="flex w-full items-center justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-center justify-center gap-3 sm:justify-between">
              <p className="truncate font-medium">
                <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#F28C28] align-middle" />
                {settings.announcementText}
              </p>
              <a
                href={telHref}
                className="hidden shrink-0 items-center gap-1.5 font-mono text-xs font-semibold text-white transition-colors hover:text-[#F28C28] sm:inline-flex"
              >
                <Phone className="h-3.5 w-3.5 text-[#F28C28]" />
                <span>{settings.phone}</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => setShowPromo(false)}
              aria-label="Dismiss announcement"
              className="shrink-0 text-slate-400 transition-colors hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* B. Premium Full-Width Sticky Header */}
      <header
        className={`w-full border-b border-slate-200 bg-white/95 text-[#17253D] backdrop-blur-md transition-shadow duration-200 ${
          scrolled ? 'shadow-md' : 'shadow-2xs'
        }`}
      >
        <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-6 lg:px-10 xl:px-14">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleGoPage('home')}
            className="flex shrink-0 items-center gap-3 text-left whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0052CC]"
          >
            <img
              src="/assets/aistudio/image_27e1fcd9.png"
              alt={`${settings.companyName} logo`}
              className="h-10 w-auto object-contain mix-blend-multiply"
            />
            <div className="flex flex-col">
              <span className="font-display text-lg font-extrabold tracking-tight text-[#071D49] sm:text-xl">
                {settings.companyName}
              </span>
              <span className="hidden text-[10px] font-semibold tracking-[0.14em] text-[#0052CC] uppercase sm:block">
                Office &amp; Industrial Storage
              </span>
            </div>
          </button>

          {/* Primary Links: Home | Shop | Categories | About Us | Contact */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-8 text-sm font-semibold text-[#17253D] lg:flex"
          >
            <button
              type="button"
              onClick={() => handleGoPage('home')}
              className={`whitespace-nowrap py-1.5 transition-colors hover:text-[#0052CC] ${
                currentPage === 'home' ? 'text-[#0052CC]' : 'text-[#17253D]'
              }`}
            >
              Home
            </button>

            <button
              type="button"
              onClick={() => handlePickCategory('all')}
              className={`whitespace-nowrap py-1.5 transition-colors hover:text-[#0052CC] ${
                currentPage === 'shop' ? 'text-[#0052CC]' : 'text-[#17253D]'
              }`}
            >
              Shop
            </button>

            <button
              type="button"
              onClick={() => setMegaOpen((prev) => !prev)}
              aria-expanded={megaOpen}
              className={`inline-flex items-center gap-1 whitespace-nowrap py-1.5 transition-colors hover:text-[#0052CC] ${
                megaOpen || currentPage === 'category' ? 'text-[#0052CC]' : 'text-[#17253D]'
              }`}
            >
              <span>Categories</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-150 ${
                  megaOpen ? 'rotate-180 text-[#0052CC]' : 'text-[#5B6B82]'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => handleGoPage('about')}
              className={`whitespace-nowrap py-1.5 transition-colors hover:text-[#0052CC] ${
                currentPage === 'about' ? 'text-[#0052CC]' : 'text-[#17253D]'
              }`}
            >
              About Us
            </button>

            <button
              type="button"
              onClick={() => handleGoPage('contact')}
              className={`whitespace-nowrap py-1.5 transition-colors hover:text-[#0052CC] ${
                currentPage === 'contact' ? 'text-[#0052CC]' : 'text-[#17253D]'
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Utility Zone: Search, Account, Wishlist, Cart */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleGoPage('admin')}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F3F7FC] px-3 py-1.5 text-xs font-semibold text-[#071D49] whitespace-nowrap transition-colors hover:border-[#0052CC] hover:text-[#0052CC] sm:inline-flex"
              >
                <Shield className="h-3.5 w-3.5 text-[#0052CC]" />
                <span>Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMegaOpen(false);
                setSearchOpen((prev) => !prev);
              }}
              aria-label="Search products"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#17253D] transition-colors hover:bg-[#F3F7FC] hover:text-[#071D49]"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (user) {
                  handleGoPage('account');
                } else {
                  void signInWithGoogle();
                }
              }}
              disabled={authBusy}
              aria-label="Account"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[#17253D] whitespace-nowrap transition-colors hover:bg-[#F3F7FC] hover:text-[#071D49]"
            >
              <UserIcon className="h-[18px] w-[18px] shrink-0" />
              <span className="hidden max-w-[90px] truncate md:inline">
                {user ? user.displayName?.split(' ')[0] || 'Account' : 'Account'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectCategory('all');
                handleGoPage('account', 'wishlist');
              }}
              aria-label="Wishlist"
              className="relative hidden h-10 w-10 items-center justify-center rounded-lg text-[#17253D] transition-colors hover:bg-[#F3F7FC] hover:text-[#071D49] sm:inline-flex"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistIds.length > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#071D49] px-1 font-mono text-[10px] font-bold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Shopping Cart"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#F28C28] px-3.5 text-xs font-bold text-white whitespace-nowrap shrink-0 shadow-xs transition-colors hover:bg-[#D97716] sm:px-4"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-[#071D49] px-1.5 font-mono text-[11px] font-bold tabular-nums text-white">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#071D49] hover:bg-[#F3F7FC] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Expanding Search Drawer */}
        {searchOpen && (
          <div className="border-t border-slate-200 bg-[#F3F7FC] px-4 py-5 text-[#17253D] shadow-lg sm:px-6 lg:px-10 xl:px-14">
            <div className="mx-auto w-full max-w-4xl">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#5B6B82]" />
                <input
                  type="search"
                  autoFocus
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search file cabinets, staff lockers, ergonomic chairs, ESD lab tables, or SKU..."
                  className="h-11 flex-1 rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-[#17253D] focus:border-[#0052CC] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-11 rounded-lg bg-[#071D49] px-5 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#0052CC]"
                >
                  Search
                </button>
              </form>

              {searchText.trim().length > 0 && (
                <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
                  {searchSuggestions.length === 0 ? (
                    <p className="px-4 py-4 text-xs text-[#5B6B82]">
                      No matching products found for &ldquo;{searchText}&rdquo;.
                    </p>
                  ) : (
                    searchSuggestions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          onOpenProduct(item);
                        }}
                        className="flex w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-[#F3F7FC]"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-12 w-14 shrink-0 rounded-lg bg-[#F3F7FC] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#071D49]">
                            {item.name}
                          </p>
                          <p className="truncate text-xs text-[#5B6B82]">
                            {item.categoryLabel} · SKU {item.sku}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#F28C28]">
                          {item.priceOnRequest ? 'Get Quote' : formatINR(item.price)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mega Menu for Categories */}
        {megaOpen && (
          <div className="hidden border-t border-slate-200 bg-white text-[#17253D] shadow-xl lg:block">
            <div className="grid w-full grid-cols-12 px-6 py-7 lg:px-10 xl:px-14">
              <div className="col-span-3 border-r border-slate-200 pr-5">
                <p className="mb-3 text-[11px] font-bold tracking-widest text-[#5B6B82] uppercase">
                  Product Divisions
                </p>
                <ul className="space-y-1">
                  {PARENT_GROUPS.map((group) => {
                    const isActive = group === activeParent;
                    const count = activeCategories.filter(
                      (c) => c.parentGroup === group
                    ).length;
                    return (
                      <li key={group}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveParent(group)}
                          onFocus={() => setActiveParent(group)}
                          className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm transition-colors ${
                            isActive
                              ? 'bg-[#071D49] font-semibold text-white'
                              : 'text-[#17253D] hover:bg-[#F3F7FC]'
                          }`}
                        >
                          <span>{group}</span>
                          <span
                            className={`font-mono text-xs ${
                              isActive ? 'text-[#F28C28]' : 'text-[#5B6B82]'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-5 space-y-2 border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={() => handlePickCategory('all')}
                    className="flex w-full items-center justify-between rounded-lg bg-[#F28C28] px-3.5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#D97716]"
                  >
                    <span>Browse Full Catalog</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGoPage('bulk-orders')}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-[#F3F7FC] px-3.5 py-2 text-xs font-semibold text-[#071D49] transition-colors hover:border-[#0052CC]"
                  >
                    <span>Bulk Orders &amp; RFQ</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="col-span-9 pl-7">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#071D49]">
                      {activeParent}
                    </h3>
                    <p className="text-xs text-[#5B6B82]">
                      Factory-direct office furniture &amp; industrial storage solutions with GST invoicing
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePickCategory('all')}
                    className="text-xs font-bold text-[#F28C28] hover:underline"
                  >
                    View All Categories →
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3.5">
                  {parentCategories.slice(0, 9).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handlePickCategory(cat.id)}
                      className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F3F7FC]/70 p-3 text-left transition-all hover:border-[#F28C28] hover:bg-white hover:shadow-xs"
                    >
                      <img
                        src={cat.bannerImage}
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        className="h-14 w-16 shrink-0 rounded-lg bg-slate-200 object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="min-w-0">
                        <span className="block truncate text-sm font-bold text-[#071D49] group-hover:text-[#F28C28]">
                          {cat.name}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-[#5B6B82]">
                          {cat.description}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="max-h-[82vh] overflow-y-auto border-t border-slate-200 bg-[#F3F7FC] px-4 py-5 text-[#17253D] lg:hidden">
            <form onSubmit={handleSearchSubmit} className="mb-4 flex gap-2">
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search chairs, lockers, file cabinets..."
                className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs focus:border-[#0052CC] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#0052CC] px-4 text-xs font-bold text-white"
              >
                Search
              </button>
            </form>

            <div className="flex flex-col gap-1 border-b border-slate-200 pb-4">
              {(
                [
                  { id: 'home', label: 'Home' },
                  { id: 'shop', label: 'Shop All Products' },
                  { id: 'bulk-orders', label: 'Bulk Orders & Estimator' },
                  { id: 'corporate-solutions', label: 'Corporate Solutions' },
                  { id: 'dealer-enquiry', label: 'Dealer Enquiry' },
                  { id: 'account', label: 'My Account & Orders' },
                  { id: 'about', label: 'About Us' },
                  { id: 'contact', label: 'Contact Us' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleGoPage(item.id)}
                  className={`rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
                    currentPage === item.id
                      ? 'bg-[#071D49] text-white'
                      : 'text-[#17253D] hover:bg-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleGoPage('admin')}
                  className="rounded-lg bg-[#0052CC] px-3 py-2.5 text-left text-sm font-bold text-white"
                >
                  Admin Console
                </button>
              )}
            </div>

            <div className="pt-4">
              <p className="px-1 pb-2 text-[11px] font-bold tracking-widest text-[#5B6B82] uppercase">
                Categories
              </p>
              <div className="grid grid-cols-2 gap-2">
                {activeCategories.slice(0, 12).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handlePickCategory(cat.id)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-xs font-semibold text-[#071D49] hover:border-[#0052CC]"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
