import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  FileText,
  Heart,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import { formatINR, getDiscountPercent } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CategoryId, PageRoute, Product } from '../types';
import { ProductCard } from './ProductCard';

export type SortOption =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'newest'
  | 'best-selling'
  | 'rating';

interface ShopPageProps {
  selectedCategory: CategoryId;
  searchQuery: string;
  sortBy: SortOption;
  compareIds: string[];
  onCategoryChange: (catId: CategoryId) => void;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: SortOption) => void;
  onNavigate: (page: PageRoute, param?: string) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product, qty?: number, finish?: string) => void;
  onToggleCompare: (productId: string) => void;
  onClearFilters: () => void;
}

const PAGE_SIZE = 15;

// Group related legacy/sub-categories when a top-level core category is chosen
const CATEGORY_EXPANSION: Partial<Record<CategoryId, CategoryId[]>> = {
  'office-chairs': [
    'office-chairs',
    'executive-chairs',
    'ergonomic-chairs',
    'revolving-chairs',
    'visitor-chairs',
    'conference-chairs',
  ],
  'office-tables': [
    'office-tables',
    'executive-tables',
    'computer-tables',
    'conference-room-furniture',
  ],
  'office-almirah': ['office-almirah', 'steel-almirah'],
  'file-cabinets': ['file-cabinets', 'metal-file-cabinets'],
  'storage-lockers': ['storage-lockers', 'metal-lockers'],
  'storage-racks': ['storage-racks', 'office-storage-cabinets'],
};

export function ShopPage({
  selectedCategory,
  searchQuery,
  sortBy,
  compareIds,
  onCategoryChange,
  onSearchChange,
  onSortChange,
  onNavigate,
  onOpenProduct,
  onAddToCart,
  onToggleCompare,
  onClearFilters,
}: ShopPageProps) {
  const { products, categories, storeLoading, cartItems, wishlistIds, toggleWishlist } =
    useStore();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [maxPrice, setMaxPrice] = useState<number>(150000);
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedMaterial, setSelectedMaterial] = useState<string>('all');
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [filtersOpenMobile, setFiltersOpenMobile] = useState(false);

  const activeCategoryMeta = categories.find((c) => c.id === selectedCategory);

  const uniqueBrands = useMemo(() => {
    const b = new Set<string>();
    products.forEach((p) => {
      if (!p.deleted && p.brand) b.add(p.brand);
    });
    return Array.from(b);
  }, [products]);

  const uniqueMaterials = useMemo(() => {
    const mats = new Set<string>();
    products.forEach((p) => {
      if (p.deleted) return;
      if (p.specs.material.includes('CRCA') || p.specs.material.includes('Steel')) {
        mats.add('CRCA / Mild Steel');
      }
      if (p.specs.material.includes('Mesh')) {
        mats.add('Breathable Mesh');
      }
      if (p.specs.material.includes('PLPB') || p.specs.material.includes('Pre-Lam')) {
        mats.add('Engineered Wood / PLPB');
      }
      if (p.specs.material.includes('ESD')) {
        mats.add('ESD Antistatic Top');
      }
    });
    return Array.from(mats);
  }, [products]);

  const productTypes = ['Storage & Filing', 'Seating', 'Tables & Desks', 'Commercial Spaces'];
  const colorOptions = ['Grey', 'Black', 'Blue', 'White', 'Walnut'];

  const categoryParentMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.parentGroup));
    return map;
  }, [categories]);

  const matchesCategorySelection = (productCatId: CategoryId, targetCatId: CategoryId) => {
    if (targetCatId === 'all') return true;
    const expanded = CATEGORY_EXPANSION[targetCatId];
    if (expanded) return expanded.includes(productCatId);
    return productCatId === targetCatId;
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (p.deleted) return false;
      if (!matchesCategorySelection(p.categoryId, selectedCategory)) return false;
      if (!p.priceOnRequest && p.price > maxPrice) return false;
      if (inStockOnly && (!p.inStock || p.stock <= 0)) return false;
      if (p.rating < minRating) return false;
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;

      if (selectedType !== 'all') {
        const pGroup = categoryParentMap.get(p.categoryId);
        if (pGroup !== selectedType) return false;
      }

      if (selectedMaterial !== 'all') {
        const m = p.specs.material.toLowerCase();
        if (
          selectedMaterial === 'CRCA / Mild Steel' &&
          !m.includes('steel') &&
          !m.includes('crca')
        )
          return false;
        if (selectedMaterial === 'Breathable Mesh' && !m.includes('mesh')) return false;
        if (
          selectedMaterial === 'Engineered Wood / PLPB' &&
          !m.includes('plpb') &&
          !m.includes('pre-lam')
        )
          return false;
        if (selectedMaterial === 'ESD Antistatic Top' && !m.includes('esd')) return false;
      }

      if (selectedColor !== 'all') {
        const matchesFinish = p.finishes.some((f) =>
          f.name.toLowerCase().includes(selectedColor.toLowerCase())
        );
        if (!matchesFinish) return false;
      }

      if (q) {
        const hay = [
          p.name,
          p.sku,
          p.categoryLabel,
          p.subCategory,
          p.brand,
          p.summary,
          p.specs.material,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'newest')
      sorted.sort((a, b) => Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival)));
    else if (sortBy === 'best-selling')
      sorted.sort(
        (a, b) =>
          Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) ||
          b.reviewCount - a.reviewCount
      );
    else if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

    return sorted;
  }, [
    products,
    selectedCategory,
    maxPrice,
    inStockOnly,
    minRating,
    selectedBrand,
    selectedType,
    selectedMaterial,
    selectedColor,
    searchQuery,
    sortBy,
    categoryParentMap,
  ]);

  const relatedCategories = useMemo(() => {
    const active = categories
      .filter((c) => c.active !== false && c.id !== selectedCategory)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    if (activeCategoryMeta) {
      const sameGroup = active.filter((c) => c.parentGroup === activeCategoryMeta.parentGroup);
      const others = active.filter((c) => c.parentGroup !== activeCategoryMeta.parentGroup);
      return [...sameGroup, ...others].slice(0, 4);
    }
    return active.slice(0, 4);
  }, [categories, selectedCategory, activeCategoryMeta]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  const resetAllFilters = () => {
    setMaxPrice(150000);
    setSelectedBrand('all');
    setSelectedType('all');
    setSelectedMaterial('all');
    setSelectedColor('all');
    setMinRating(0);
    setInStockOnly(false);
    setVisibleCount(PAGE_SIZE);
    onClearFilters();
  };

  return (
    <div className="bg-[#F3F7FC] pb-20 text-[#17253D]">
      {/* Category / Shop Banner */}
      <section className="relative overflow-hidden bg-[#071D49] text-white">
        {activeCategoryMeta?.bannerImage && (
          <img
            src={activeCategoryMeta.bannerImage}
            alt={activeCategoryMeta.name}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-20"
          />
        )}
        <div className="relative w-full px-4 py-12 sm:px-6 lg:px-10 xl:px-14">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#F28C28]"
            >
              Home
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => {
                onCategoryChange('all');
                onNavigate('shop');
              }}
              className="hover:text-[#F28C28]"
            >
              Shop
            </button>
            {activeCategoryMeta && (
              <>
                <span>/</span>
                <span className="font-semibold text-[#F28C28]">{activeCategoryMeta.name}</span>
              </>
            )}
          </div>

          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            {activeCategoryMeta
              ? activeCategoryMeta.name
              : 'Office Furniture & Industrial Storage Catalog'}
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-300">
            {activeCategoryMeta
              ? activeCategoryMeta.description
              : 'Browse factory-direct File Cabinets, Staff Lockers, Storage Racks, Office Almirahs, Chairs, Tables, Modular Workstations, Laboratory & Hospital Furniture.'}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="w-full px-4 pt-8 sm:px-6 lg:px-10 xl:px-14">
        {/* Top Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFiltersOpenMobile((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-[#071D49] lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#0052CC]" />
              <span>Filters</span>
            </button>
            <p className="text-sm font-medium text-[#5B6B82]">
              Showing{' '}
              <span className="font-mono font-bold text-[#071D49]">
                {filteredProducts.length}
              </span>{' '}
              {filteredProducts.length === 1 ? 'product' : 'products'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#5B6B82]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search name, SKU, or spec..."
                className="h-9 w-52 rounded-lg border border-slate-300 bg-[#F3F7FC] pr-3 pl-8 text-xs text-[#17253D] focus:border-[#071D49] focus:bg-white focus:outline-none sm:w-60"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label="Sort products"
              className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#071D49] focus:border-[#071D49] focus:outline-none"
            >
              <option value="featured">Sort: Popularity</option>
              <option value="best-selling">Sort: Best Selling</option>
              <option value="newest">Sort: New Arrivals</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Customer Rating</option>
            </select>

            {/* Grid / List View Switch */}
            <div className="flex items-center rounded-lg border border-slate-200 bg-[#F3F7FC] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#071D49] shadow-2xs'
                    : 'text-[#5B6B82] hover:text-[#071D49]'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-[#071D49] shadow-2xs'
                    : 'text-[#5B6B82] hover:text-[#071D49]'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* Sidebar Filters */}
          <aside
            className={`lg:col-span-3 xl:col-span-2 ${
              filtersOpenMobile ? 'block' : 'hidden lg:block'
            } space-y-5`}
          >
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h2 className="font-display text-xs font-bold tracking-widest text-[#071D49] uppercase">
                  Filter Catalog
                </h2>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#F28C28] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Categories */}
              <div className="mt-4">
                <p className="text-xs font-bold text-[#071D49]">
                  Categories ({categories.filter((c) => c.active !== false).length})
                </p>
                <div className="mt-2 max-h-64 space-y-1 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => {
                      onCategoryChange('all');
                      onNavigate('shop');
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                      selectedCategory === 'all'
                        ? 'bg-[#071D49] font-bold text-white'
                        : 'text-[#5B6B82] hover:bg-[#F3F7FC] hover:text-[#071D49]'
                    }`}
                  >
                    <span>All Products</span>
                    <span className="font-mono text-[11px]">
                      {products.filter((p) => !p.deleted).length}
                    </span>
                  </button>
                  {categories
                    .filter((c) => c.active !== false)
                    .sort((a, b) => a.displayOrder - b.displayOrder)
                    .map((cat) => {
                      const count = products.filter(
                        (p) => !p.deleted && matchesCategorySelection(p.categoryId, cat.id)
                      ).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            onCategoryChange(cat.id);
                            onNavigate('category', cat.id);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                            selectedCategory === cat.id
                              ? 'bg-[#071D49] font-bold text-white'
                              : 'text-[#5B6B82] hover:bg-[#F3F7FC] hover:text-[#071D49]'
                          }`}
                        >
                          <span className="truncate pr-2">{cat.name}</span>
                          <span className="font-mono text-[11px]">{count}</span>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Max Price */}
              <div className="mt-5 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#071D49]">Max Budget</span>
                  <span className="font-mono font-bold text-[#F28C28]">
                    {formatINR(maxPrice)}
                  </span>
                </div>
                <input
                  type="range"
                  min={2500}
                  max={150000}
                  step={1000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="mt-2 w-full accent-[#F28C28]"
                />
              </div>

              {/* Division */}
              <div className="mt-5 border-t border-slate-200 pt-4">
                <p className="text-xs font-bold text-[#071D49]">Division</p>
                <div className="mt-2 space-y-1.5">
                  <label className="flex items-center gap-2 text-xs text-[#17253D]">
                    <input
                      type="radio"
                      name="typeFilter"
                      checked={selectedType === 'all'}
                      onChange={() => setSelectedType('all')}
                      className="accent-[#0052CC]"
                    />
                    <span>All Divisions</span>
                  </label>
                  {productTypes.map((pt) => (
                    <label key={pt} className="flex items-center gap-2 text-xs text-[#17253D]">
                      <input
                        type="radio"
                        name="typeFilter"
                        checked={selectedType === pt}
                        onChange={() => setSelectedType(pt)}
                        className="accent-[#0052CC]"
                      />
                      <span>{pt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Material */}
              <div className="mt-5 border-t border-slate-200 pt-4">
                <p className="text-xs font-bold text-[#071D49]">Material</p>
                <div className="mt-2 space-y-1.5">
                  <label className="flex items-center gap-2 text-xs text-[#17253D]">
                    <input
                      type="radio"
                      name="matFilter"
                      checked={selectedMaterial === 'all'}
                      onChange={() => setSelectedMaterial('all')}
                      className="accent-[#0052CC]"
                    />
                    <span>All Materials</span>
                  </label>
                  {uniqueMaterials.map((m) => (
                    <label key={m} className="flex items-center gap-2 text-xs text-[#17253D]">
                      <input
                        type="radio"
                        name="matFilter"
                        checked={selectedMaterial === m}
                        onChange={() => setSelectedMaterial(m)}
                        className="accent-[#0052CC]"
                      />
                      <span>{m}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Brand */}
              {uniqueBrands.length > 0 && (
                <div className="mt-5 border-t border-slate-200 pt-4">
                  <p className="text-xs font-bold text-[#071D49]">Brand / Series</p>
                  <select
                    value={selectedBrand}
                    onChange={(e) => setSelectedBrand(e.target.value)}
                    className="mt-2 h-9 w-full rounded-lg border border-slate-300 bg-[#F3F7FC] px-2.5 text-xs text-[#17253D] focus:border-[#071D49] focus:outline-none"
                  >
                    <option value="all">All Brands</option>
                    {uniqueBrands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Finish */}
              <div className="mt-5 border-t border-slate-200 pt-4">
                <p className="text-xs font-bold text-[#071D49]">Color Finish</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedColor('all')}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      selectedColor === 'all'
                        ? 'border-[#071D49] bg-[#071D49] text-white'
                        : 'border-slate-200 text-[#5B6B82]'
                    }`}
                  >
                    Any
                  </button>
                  {colorOptions.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        selectedColor === c
                          ? 'border-[#071D49] bg-[#071D49] text-white'
                          : 'border-slate-200 text-[#5B6B82] hover:border-[#0052CC]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rating & Stock */}
              <div className="mt-5 space-y-3 border-t border-slate-200 pt-4">
                <p className="text-xs font-bold text-[#071D49]">Customer Rating</p>
                <div className="flex flex-wrap gap-1.5">
                  {[0, 4, 4.5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setMinRating(r)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        minRating === r
                          ? 'border-[#F28C28] bg-[#F28C28]/10 text-[#F28C28]'
                          : 'border-slate-200 text-[#5B6B82]'
                      }`}
                    >
                      {r === 0 ? (
                        <span>All</span>
                      ) : (
                        <>
                          <Star className="h-3 w-3 fill-[#F28C28] text-[#F28C28]" />
                          <span>{r}+</span>
                        </>
                      )}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-2 pt-2 text-xs font-semibold text-[#071D49]">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#F28C28]"
                  />
                  <span>In Stock Only (Ready Dispatch)</span>
                </label>
              </div>
            </div>
          </aside>

          {/* Product Grid / List */}
          <div className="lg:col-span-9 xl:col-span-10">
            {storeLoading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="aspect-[4/3] w-full animate-pulse bg-slate-200" />
                    <div className="space-y-3 p-4">
                      <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200" />
                      <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200" />
                      <div className="h-9 w-full animate-pulse rounded-lg bg-slate-200" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleProducts.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-2xs">
                <h3 className="font-display text-2xl font-bold text-[#071D49]">
                  No products match these filters
                </h3>
                <p className="mt-1.5 text-sm text-[#5B6B82]">
                  Reset your filters or explore another product category.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-5 rounded-lg bg-[#F28C28] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#D97716]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                    {visibleProducts.map((product) => (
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
                ) : (
                  <div className="space-y-4">
                    {visibleProducts.map((product) => {
                      const qtyInCart = cartItems
                        .filter((i) => i.product.id === product.id)
                        .reduce((s, i) => s + i.quantity, 0);
                      const isSaved = wishlistIds.includes(product.id);
                      const discountPct = getDiscountPercent(product.price, product.originalPrice);
                      return (
                        <article
                          key={product.id}
                          className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition-shadow hover:shadow-md sm:flex-row"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenProduct(product)}
                            className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#F3F7FC] sm:w-64"
                          >
                            <img
                              src={product.image}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </button>

                          <div className="flex flex-1 flex-col justify-between p-5">
                            <div>
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-bold tracking-wider text-[#0052CC] uppercase">
                                  {product.categoryLabel} · {product.sku}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="inline-flex items-center gap-1 font-mono font-bold text-[#071D49]">
                                    <Star className="h-3.5 w-3.5 fill-[#F28C28] text-[#F28C28]" />
                                    {product.rating.toFixed(1)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => toggleWishlist(product.id)}
                                    aria-label="Save item"
                                    className="text-slate-400 hover:text-rose-600"
                                  >
                                    <Heart
                                      className={`h-4 w-4 ${
                                        isSaved ? 'fill-rose-600 text-rose-600' : ''
                                      }`}
                                    />
                                  </button>
                                </div>
                              </div>

                              <h3 className="mt-1 font-display text-lg font-bold text-[#071D49]">
                                <button
                                  type="button"
                                  onClick={() => onOpenProduct(product)}
                                  className="text-left hover:text-[#F28C28]"
                                >
                                  {product.name}
                                </button>
                              </h3>

                              <p className="mt-1.5 text-xs leading-relaxed text-[#5B6B82]">
                                {product.summary}
                              </p>

                              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[#17253D]">
                                <span className="rounded-md bg-[#F3F7FC] px-2.5 py-1">
                                  {product.specs.dimensions}
                                </span>
                                <span className="rounded-md bg-[#F3F7FC] px-2.5 py-1">
                                  {product.specs.material}
                                </span>
                              </div>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                              <div>
                                {product.priceOnRequest ? (
                                  <span className="font-display text-base font-extrabold text-[#071D49]">
                                    Get Quote
                                  </span>
                                ) : (
                                  <div className="flex items-baseline gap-2">
                                    <span className="font-mono text-lg font-bold text-[#071D49]">
                                      {formatINR(product.price)}
                                    </span>
                                    {discountPct > 0 && (
                                      <span className="font-mono text-xs text-slate-400 line-through">
                                        {formatINR(product.originalPrice)}
                                      </span>
                                    )}
                                    <span className="text-[11px] text-[#5B6B82]">
                                      / {product.unit} + GST
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onOpenProduct(product)}
                                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#071D49] hover:border-[#071D49]"
                                >
                                  View Details
                                </button>
                                {product.priceOnRequest ? (
                                  <button
                                    type="button"
                                    onClick={() => onOpenProduct(product)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#071D49] px-4 py-2 text-xs font-bold text-white hover:bg-[#0052CC]"
                                  >
                                    <FileText className="h-3.5 w-3.5" />
                                    <span>Get Quote</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAddToCart(
                                        product,
                                        product.moq,
                                        product.finishes[0]?.name || 'Standard Finish'
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F28C28] px-4 py-2 text-xs font-bold text-white hover:bg-[#D97716]"
                                  >
                                    {qtyInCart > 0 ? (
                                      <>
                                        <Check className="h-3.5 w-3.5" />
                                        <span>In Cart ({qtyInCart})</span>
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="h-3.5 w-3.5" />
                                        <span>Add to Cart</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {visibleCount < filteredProducts.length && (
                  <div className="mt-10 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="rounded-lg border border-[#071D49] bg-white px-7 py-3 text-xs font-bold tracking-wider text-[#071D49] uppercase transition-colors hover:bg-[#071D49] hover:text-white"
                    >
                      Load More Products ({filteredProducts.length - visibleCount} remaining)
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Related Categories Strip */}
            {relatedCategories.length > 0 && (
              <section className="mt-14 border-t border-slate-200 pt-10">
                <h2 className="font-display text-2xl font-extrabold text-[#071D49]">
                  Related Categories
                </h2>
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {relatedCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onCategoryChange(cat.id);
                        onNavigate('category', cat.id);
                      }}
                      className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-[#0052CC] hover:shadow-xs"
                    >
                      <div>
                        <p className="text-[10px] font-bold tracking-widest text-[#0052CC] uppercase">
                          {cat.parentGroup}
                        </p>
                        <p className="mt-1 font-display text-base font-bold text-[#071D49] group-hover:text-[#0052CC]">
                          {cat.name}
                        </p>
                      </div>
                      <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-[#5B6B82] group-hover:text-[#071D49]">
                        <span>Browse</span>
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
