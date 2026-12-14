import { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  CloudUpload,
  Download,
  Edit3,
  Lock,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ADMIN_EMAIL, uploadImageToStorage } from '../lib/firebase';
import { STUDIO_IMAGES, formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import {
  CategoryGroup,
  CouponCode,
  CustomerReview,
  NewsletterRecord,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  Product,
  StoreBanner,
  StoreSettings,
  SubmittedEnquiry,
  UserProfile,
} from '../types';
import { downloadInvoiceFile } from '../utils/invoice';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'coupons'
  | 'banners'
  | 'testimonials'
  | 'enquiries'
  | 'customers'
  | 'settings';

export function AdminDashboardPage() {
  const {
    user,
    isAdmin,
    signInWithGoogle,
    products,
    categories,
    coupons,
    banners,
    reviews,
    settings,
    saveProductAdmin,
    deleteProductAdmin,
    saveCategoryAdmin,
    saveCouponAdmin,
    deleteCouponAdmin,
    saveBannerAdmin,
    deleteBannerAdmin,
    saveReviewAdmin,
    deleteReviewAdmin,
    saveSettingsAdmin,
    updateOrderAdmin,
    updateEnquiryAdmin,
    loadAdminDashboardData,
    syncCatalogToCloudAdmin,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [enquiries, setEnquiries] = useState<SubmittedEnquiry[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  const [editSettings, setEditSettings] = useState<StoreSettings>(settings);

  // Full Product Modal (Add or Edit)
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [draftProduct, setDraftProduct] = useState<Product | null>(null);
  const [sizesInput, setSizesInput] = useState('');
  const [galleryInput, setGalleryInput] = useState('');

  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceVal, setEditingPriceVal] = useState('');
  const [editingStockVal, setEditingStockVal] = useState('');

  // Coupons
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponDesc, setNewCouponDesc] = useState('');
  const [newCouponVal, setNewCouponVal] = useState('10');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'flat'>('percent');
  const [newCouponMin, setNewCouponMin] = useState('15000');

  // Banners & Categories & Testimonials
  const [editingBanner, setEditingBanner] = useState<StoreBanner | null>(null);
  const [editingCat, setEditingCat] = useState<CategoryGroup | null>(null);
  const [draftReview, setDraftReview] = useState<Partial<CustomerReview>>({
    author: '',
    location: 'New Delhi',
    productName: 'Executive Seating / Storage',
    productId: products[0]?.id || 'high-back-director-chair',
    rating: 5,
    comment: '',
    verifiedBuyer: true,
    featured: true,
  });

  useEffect(() => {
    setEditSettings(settings);
  }, [settings]);

  const refreshAdmin = async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const data = await loadAdminDashboardData();
      setOrders(data.orders);
      setUsersList(data.users);
      setEnquiries(data.enquiries);
      setSubscribers(data.subscribers);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void refreshAdmin();
    }
  }, [isAdmin]);

  const notify = (msg: string) => {
    setErrorBanner('');
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 3500);
  };

  const failNotice = (msg: string) => {
    setErrorBanner(msg);
    window.setTimeout(() => setErrorBanner(''), 4500);
  };

  const openNewProductModal = () => {
    const defaultCat = categories[0];
    const template: Product = {
      id: `prod_${Date.now()}`,
      sku: `CC-${Math.floor(100 + Math.random() * 899)}`,
      name: '',
      categoryId: defaultCat?.id || 'office-chairs',
      categoryLabel: defaultCat?.name || 'Office Chairs',
      subCategory: defaultCat?.subItems[0] || 'Commercial Furniture',
      brand: settings.companyName,
      price: 8990,
      originalPrice: 10990,
      priceOnRequest: false,
      availableSizes: ['Standard Commercial'],
      unit: 'Piece',
      moq: 1,
      stock: 20,
      inStock: true,
      featured: true,
      isNewArrival: true,
      image: defaultCat?.bannerImage || STUDIO_IMAGES.chair,
      galleryImages: [defaultCat?.bannerImage || STUDIO_IMAGES.chair],
      summary: '',
      highlights: ['7-tank anti-rust epoxy coating', '18% GST Invoice eligible', 'Pan-India freight'],
      finishes: [
        { name: 'Slate Grey', swatch: '#475569' },
        { name: 'Deep Navy', swatch: '#071D49' },
      ],
      specs: {
        dimensions: 'Standard Commercial Dimensions',
        material: 'Prime CRCA Steel / Commercial Mesh',
        finishType: 'Epoxy Powder Coated',
        loadCapacity: '120 kg',
        lockType: 'Standard Commercial',
        warranty: '24 Months',
        leadTime: '3–5 Business Days',
      },
      rating: 4.8,
      reviewCount: 1,
      tag: 'New Release',
    };
    setDraftProduct(template);
    setSizesInput((template.availableSizes || []).join(', '));
    setGalleryInput((template.galleryImages || []).join(', '));
    setProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setDraftProduct({ ...prod, specs: { ...prod.specs } });
    setSizesInput((prod.availableSizes || [prod.specs.dimensions]).join(', '));
    setGalleryInput((prod.galleryImages || [prod.image]).join(', '));
    setProductModalOpen(true);
  };

  const handleStorageUpload = async (
    file: File | undefined,
    folder: 'products' | 'categories' | 'banners' | 'seo',
    onSuccess: (url: string) => void
  ) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadImageToStorage(file, folder);
      onSuccess(url);
      notify('Image uploaded to Firebase Storage successfully.');
    } catch (err) {
      failNotice(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Lock className="mx-auto h-10 w-10 text-[#0052CC]" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#071D49]">
            Admin Console Access
          </h1>
          <p className="mt-2 text-sm text-[#5B6B82]">
            Sign in with the verified store administrator account (<strong>{ADMIN_EMAIL}</strong>)
            to manage products, categories, orders, testimonials, SEO, and storefront settings.
          </p>
          {!user && (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="mt-6 rounded-lg bg-[#0052CC] px-6 py-3 text-sm font-bold text-white hover:bg-[#003D99]"
            >
              Sign In as Admin with Google
            </button>
          )}
        </div>
      </div>
    );
  }

  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled' && o.status !== 'Refunded')
    .reduce((s, o) => s + o.totalAmount, 0);
  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;

  const statusBuckets = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'].map(
    (st) => ({
      status: st,
      count: orders.filter((o) => o.status === st).length,
      value: orders
        .filter((o) => o.status === st)
        .reduce((s, o) => s + o.totalAmount, 0),
    })
  );
  const maxBucketVal = Math.max(1, ...statusBuckets.map((b) => b.value));

  const handleSaveModalProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftProduct || !draftProduct.name.trim() || !draftProduct.sku.trim()) return;
    const cat = categories.find((c) => c.id === draftProduct.categoryId) || categories[0];
    const parsedSizes = sizesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedGallery = galleryInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const finalized: Product = {
      ...draftProduct,
      sku: draftProduct.sku.trim().toUpperCase(),
      name: draftProduct.name.trim(),
      categoryLabel: cat?.name || draftProduct.categoryLabel,
      availableSizes: parsedSizes.length > 0 ? parsedSizes : [draftProduct.specs.dimensions],
      galleryImages: parsedGallery.length > 0 ? parsedGallery : [draftProduct.image],
      inStock: draftProduct.stock > 0,
    };

    try {
      await saveProductAdmin(finalized);
      setProductModalOpen(false);
      setDraftProduct(null);
      notify(`Saved product "${finalized.name}" (${finalized.sku}).`);
    } catch (err) {
      failNotice(err instanceof Error ? err.message : 'Unable to save product.');
    }
  };

  const handleSaveInlineProduct = async (p: Product) => {
    const nextPrice = Math.max(0, Number(editingPriceVal) || p.price);
    const nextStock = Math.max(0, Number(editingStockVal) || 0);
    await saveProductAdmin({
      ...p,
      price: nextPrice,
      stock: nextStock,
      inStock: nextStock > 0,
    });
    setEditingPriceId(null);
    notify(`Updated ${p.sku} (${formatINR(nextPrice)}, stock ${nextStock}).`);
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim()) return;
    const code = newCouponCode.trim().toUpperCase();
    const c: CouponCode = {
      id: `coupon_${code.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      code,
      description: newCouponDesc.trim() || `${newCouponVal}% promotional discount`,
      discountType: newCouponType,
      discountValue: Math.max(1, Number(newCouponVal) || 10),
      minOrderAmount: Math.max(0, Number(newCouponMin) || 0),
      maxDiscount: newCouponType === 'percent' ? 10000 : Number(newCouponVal),
      active: true,
    };
    await saveCouponAdmin(c);
    setNewCouponCode('');
    setNewCouponDesc('');
    notify(`Coupon ${code} saved.`);
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftReview.author?.trim() || !draftReview.comment?.trim()) return;
    const rec: CustomerReview = {
      id: `rev_${Date.now()}`,
      productId: draftReview.productId || products[0]?.id || 'high-back-director-chair',
      productName: draftReview.productName?.trim() || 'Commercial Installation',
      author: draftReview.author.trim(),
      location: draftReview.location?.trim() || 'New Delhi',
      date: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      rating: Number(draftReview.rating || 5),
      comment: draftReview.comment.trim(),
      verifiedBuyer: Boolean(draftReview.verifiedBuyer),
      featured: Boolean(draftReview.featured),
    };
    await saveReviewAdmin(rec);
    setDraftReview({
      ...draftReview,
      author: '',
      comment: '',
    });
    notify(`Testimonial from "${rec.author}" added.`);
  };

  return (
    <div className="bg-[#F3F7FC] py-8 text-[#17253D]">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#0052CC] uppercase">
              Store Operations &amp; CMS Console
            </p>
            <h1 className="font-display text-2xl font-extrabold text-[#071D49]">
              Admin Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                const count = await syncCatalogToCloudAdmin();
                notify(`Synced ${count} catalog, banner, coupon & setting documents to Firestore.`);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#071D49] bg-[#F3F7FC] px-4 py-2 text-xs font-bold text-[#071D49] transition-colors hover:bg-[#071D49] hover:text-white"
            >
              <CloudUpload className="h-4 w-4 text-[#0052CC]" />
              <span>Sync Starter Catalog to Cloud</span>
            </button>
            <button
              type="button"
              onClick={() => void refreshAdmin()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#071D49] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0052CC]"
            >
              <RefreshCw className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh Data</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            <span>{feedback}</span>
          </div>
        )}

        {errorBanner && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
            {errorBanner}
          </div>
        )}

        {/* Admin Tabs */}
        <div className="mt-5 flex flex-wrap gap-1.5">
          {(
            [
              ['overview', 'Overview'],
              ['products', `Products (${products.filter((p) => !p.deleted).length})`],
              ['categories', `Categories (${categories.length})`],
              ['orders', `Orders (${orders.length})`],
              ['coupons', `Coupons (${coupons.length})`],
              ['banners', `Banners (${banners.length})`],
              ['testimonials', `Testimonials (${reviews.length})`],
              ['enquiries', `Enquiries (${enquiries.length})`],
              ['customers', `Customers (${usersList.length})`],
              ['settings', 'Settings & SEO'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === id
                  ? 'bg-[#0052CC] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-[#17253D] hover:border-[#071D49]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <p className="text-xs font-medium text-[#5B6B82]">Total Sales (Incl. GST)</p>
                <p className="mt-1 font-mono text-2xl font-bold text-[#0052CC]">
                  {formatINR(totalRevenue)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <p className="text-xs font-medium text-[#5B6B82]">Total Orders</p>
                <p className="mt-1 font-mono text-2xl font-bold text-[#071D49]">{orders.length}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <p className="text-xs font-medium text-[#5B6B82]">Pending Orders</p>
                <p className="mt-1 font-mono text-2xl font-bold text-amber-600">
                  {pendingOrdersCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <p className="text-xs font-medium text-[#5B6B82]">Total Customers</p>
                <p className="mt-1 font-mono text-2xl font-bold text-[#071D49]">
                  {usersList.length}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-[#5B6B82]">Active Catalog Products</p>
                <p className="mt-1 font-mono text-xl font-bold text-[#071D49]">
                  {products.filter((p) => !p.deleted).length}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-[#5B6B82]">Bulk RFQ &amp; Enquiries</p>
                <p className="mt-1 font-mono text-xl font-bold text-[#071D49]">
                  {enquiries.length}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-[#5B6B82]">Newsletter Subscribers</p>
                <p className="mt-1 font-mono text-xl font-bold text-[#071D49]">
                  {subscribers.length}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-[#071D49]">
                <BarChart3 className="h-4 w-4 text-[#0052CC]" />
                <span>Order Value by Fulfillment Stage</span>
              </h2>
              <div className="mt-5 grid h-44 grid-cols-5 items-end gap-4 border-b border-slate-200 pb-3">
                {statusBuckets.map((b) => {
                  const pct = Math.max(8, Math.round((b.value / maxBucketVal) * 100));
                  return (
                    <div key={b.status} className="flex h-full flex-col items-center justify-end">
                      <span className="mb-1 font-mono text-[10px] font-bold text-[#5B6B82]">
                        {formatINR(b.value)}
                      </span>
                      <div
                        className="w-full max-w-[56px] rounded-t-lg bg-[#071D49] transition-all"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 grid grid-cols-5 gap-4 text-center text-xs font-bold text-[#17253D]">
                {statusBuckets.map((b) => (
                  <div key={b.status}>
                    {b.status} ({b.count})
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {tab === 'products' && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <h2 className="font-display text-base font-extrabold text-[#071D49]">
                  Product Catalog Manager
                </h2>
                <p className="text-xs text-[#5B6B82]">
                  Edit pricing inline or open full editor to upload images, edit specs, sizes, and
                  toggle Get Quote mode.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewProductModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0052CC] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#003D99]"
              >
                <Plus className="h-4 w-4" />
                <span>Add Product</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[#5B6B82]">
                    <th className="py-2 pr-3">Product / SKU</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3">Price (₹)</th>
                    <th className="py-2 pr-3">Stock</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products
                    .filter((p) => !p.deleted)
                    .map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              className="h-9 w-11 shrink-0 rounded bg-[#F3F7FC] object-cover"
                            />
                            <div>
                              <p className="font-bold text-[#071D49]">{p.name}</p>
                              <p className="font-mono text-[11px] text-[#5B6B82]">
                                {p.sku}
                                {p.priceOnRequest ? ' · Get Quote Mode' : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 text-[#17253D]">{p.categoryLabel}</td>
                        <td className="py-2.5 pr-3 font-mono font-bold">
                          {editingPriceId === p.id ? (
                            <input
                              type="number"
                              value={editingPriceVal}
                              onChange={(e) => setEditingPriceVal(e.target.value)}
                              className="h-7 w-24 rounded border border-[#0052CC] px-2"
                            />
                          ) : p.priceOnRequest ? (
                            <span className="text-[#0052CC]">Get Quote</span>
                          ) : (
                            formatINR(p.price)
                          )}
                        </td>
                        <td className="py-2.5 pr-3 font-mono">
                          {editingPriceId === p.id ? (
                            <input
                              type="number"
                              value={editingStockVal}
                              onChange={(e) => setEditingStockVal(e.target.value)}
                              className="h-7 w-16 rounded border border-[#0052CC] px-2"
                            />
                          ) : (
                            p.stock
                          )}
                        </td>
                        <td className="space-x-2.5 py-2.5 text-right whitespace-nowrap">
                          {editingPriceId === p.id ? (
                            <button
                              type="button"
                              onClick={() => void handleSaveInlineProduct(p)}
                              className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              Save
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPriceId(p.id);
                                setEditingPriceVal(String(p.price));
                                setEditingStockVal(String(p.stock));
                              }}
                              className="text-xs font-bold text-[#071D49] hover:text-[#0052CC]"
                            >
                              Quick Edit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditProductModal(p)}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-bold text-[#071D49] hover:border-[#0052CC]"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Full Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteProductAdmin(p.id);
                              notify(`Removed ${p.name} from storefront.`);
                            }}
                            aria-label="Delete product"
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="inline h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {tab === 'categories' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={c.bannerImage}
                      alt={c.name}
                      referrerPolicy="no-referrer"
                      className="h-12 w-14 shrink-0 rounded-lg bg-[#F3F7FC] object-cover"
                    />
                    <div>
                      <p className="font-display text-sm font-bold text-[#071D49]">{c.name}</p>
                      <p className="mt-0.5 text-[11px] text-[#5B6B82]">
                        {c.parentGroup} · {c.active ? 'Active' : 'Hidden'}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[#17253D]">{c.description}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingCat(c)}
                    className="shrink-0 font-bold text-[#0052CC] hover:underline"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>

            {editingCat && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveCategoryAdmin(editingCat);
                  setEditingCat(null);
                  notify('Category updated live.');
                }}
                className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs lg:col-span-4"
              >
                <h3 className="font-display text-base font-extrabold text-[#071D49]">
                  Edit: {editingCat.name}
                </h3>
                <input
                  type="text"
                  value={editingCat.name}
                  onChange={(e) => setEditingCat({ ...editingCat, name: e.target.value })}
                  className="h-9 w-full rounded-lg border border-slate-300 px-3"
                />
                <textarea
                  rows={3}
                  value={editingCat.description}
                  onChange={(e) =>
                    setEditingCat({ ...editingCat, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 p-2.5"
                />
                <div>
                  <label className="font-bold text-[#071D49]">Category Image URL</label>
                  <input
                    type="text"
                    value={editingCat.bannerImage}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, bannerImage: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                  />
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F3F7FC] px-3 py-1.5 font-semibold text-[#071D49] hover:border-[#0052CC]">
                    <Upload className="h-3.5 w-3.5 text-[#0052CC]" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        void handleStorageUpload(e.target.files?.[0], 'categories', (url) =>
                          setEditingCat((prev) => (prev ? { ...prev, bannerImage: url } : null))
                        )
                      }
                    />
                  </label>
                </div>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingCat.active}
                    onChange={(e) => setEditingCat({ ...editingCat, active: e.target.checked })}
                  />
                  <span>Category Active on Storefront</span>
                </label>
                <button
                  type="submit"
                  className="h-9 w-full rounded-lg bg-[#0052CC] font-bold text-white hover:bg-[#003D99]"
                >
                  Save Category
                </button>
              </form>
            )}
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === 'orders' && (
          <div className="mt-6 space-y-4">
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-[#5B6B82]">
                No customer orders found yet.
              </div>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3">
                    <div>
                      <span className="font-mono text-sm font-bold text-[#0052CC]">
                        {ord.orderNumber}
                      </span>{' '}
                      · <strong className="text-[#071D49]">{ord.customerName}</strong> ({ord.phone})
                      <p className="text-[#5B6B82]">
                        {ord.shippingAddress.city}, {ord.shippingAddress.state} -{' '}
                        {ord.shippingAddress.pincode}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#071D49]">
                        {formatINR(ord.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => downloadInvoiceFile(ord, settings)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-bold text-[#071D49] hover:border-[#0052CC]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Invoice</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="block text-[11px] text-[#5B6B82]">Order Status</label>
                      <select
                        value={ord.status}
                        onChange={async (e) => {
                          const nextStatus = e.target.value as OrderStatus;
                          await updateOrderAdmin(ord.id, {
                            status: nextStatus,
                            paymentStatus: ord.paymentStatus,
                            trackingNote: ord.trackingNote,
                            trackingNumber: ord.trackingNumber,
                          });
                          setOrders((prev) =>
                            prev.map((x) =>
                              x.id === ord.id ? { ...x, status: nextStatus } : x
                            )
                          );
                          notify(`Order ${ord.orderNumber} updated to ${nextStatus}.`);
                        }}
                        className="mt-1 h-8 w-full rounded border border-slate-300 px-2"
                      >
                        {[
                          'Pending',
                          'Confirmed',
                          'Processing',
                          'Shipped',
                          'Out for Delivery',
                          'Delivered',
                          'CancelRequested',
                          'Cancelled',
                          'Refunded',
                        ].map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#5B6B82]">Payment Status</label>
                      <select
                        value={ord.paymentStatus}
                        onChange={async (e) => {
                          const nextPay = e.target.value as PaymentStatus;
                          await updateOrderAdmin(ord.id, {
                            status: ord.status,
                            paymentStatus: nextPay,
                            trackingNote: ord.trackingNote,
                            trackingNumber: ord.trackingNumber,
                          });
                          setOrders((prev) =>
                            prev.map((x) =>
                              x.id === ord.id ? { ...x, paymentStatus: nextPay } : x
                            )
                          );
                          notify(`Payment status updated to ${nextPay}.`);
                        }}
                        className="mt-1 h-8 w-full rounded border border-slate-300 px-2"
                      >
                        {['Pending', 'Paid', 'TestPaid', 'Failed', 'Refunded'].map((ps) => (
                          <option key={ps} value={ps}>
                            {ps}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-[#5B6B82]">
                        AWB / Tracking Note
                      </label>
                      <input
                        type="text"
                        defaultValue={ord.trackingNote || ''}
                        onBlur={async (e) => {
                          await updateOrderAdmin(ord.id, {
                            status: ord.status,
                            paymentStatus: ord.paymentStatus,
                            trackingNote: e.target.value,
                            trackingNumber: ord.trackingNumber,
                          });
                          notify('Tracking note saved.');
                        }}
                        className="mt-1 h-8 w-full rounded border border-slate-300 px-2"
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* COUPONS TAB */}
        {tab === 'coupons' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddCoupon}
              className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4"
            >
              <h2 className="font-display text-base font-extrabold text-[#071D49]">
                Create Discount Coupon
              </h2>
              <input
                type="text"
                required
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                placeholder="Code (e.g. FESTIVE15)"
                className="h-9 w-full rounded-lg border border-slate-300 px-3 font-mono text-xs uppercase"
              />
              <input
                type="text"
                value={newCouponDesc}
                onChange={(e) => setNewCouponDesc(e.target.value)}
                placeholder="Description"
                className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newCouponType}
                  onChange={(e) => setNewCouponType(e.target.value as 'percent' | 'flat')}
                  className="h-9 rounded-lg border border-slate-300 px-2 text-xs"
                >
                  <option value="percent">% Off</option>
                  <option value="flat">₹ Flat</option>
                </select>
                <input
                  type="number"
                  value={newCouponVal}
                  onChange={(e) => setNewCouponVal(e.target.value)}
                  placeholder="Value"
                  className="h-9 rounded-lg border border-slate-300 px-2 text-xs"
                />
                <input
                  type="number"
                  value={newCouponMin}
                  onChange={(e) => setNewCouponMin(e.target.value)}
                  placeholder="Min ₹"
                  className="h-9 rounded-lg border border-slate-300 px-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="h-9 w-full rounded-lg bg-[#0052CC] text-xs font-bold text-white hover:bg-[#003D99]"
              >
                Save Coupon
              </button>
            </form>

            <div className="space-y-3 lg:col-span-8">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-xs"
                >
                  <div>
                    <p className="font-mono text-sm font-bold text-[#0052CC]">{c.code}</p>
                    <p className="text-[#5B6B82]">{c.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void saveCouponAdmin({ ...c, active: !c.active })}
                      className={`rounded-md px-3 py-1 font-bold ${
                        c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {c.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteCouponAdmin(c.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BANNERS TAB */}
        {tab === 'banners' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-extrabold text-[#071D49]">
                  Hero &amp; Offer Banners
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setEditingBanner({
                      id: `banner_${Date.now()}`,
                      placement: 'hero',
                      kicker: 'New Campaign',
                      headline: 'New Collection Release',
                      subcopy: 'Commercial office furniture engineered for reliability.',
                      ctaLabel: 'Explore Products',
                      categoryId: 'all',
                      image: STUDIO_IMAGES.heroLuxury,
                      displayOrder: banners.length + 1,
                      active: true,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0052CC] px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Banner</span>
                </button>
              </div>
              {banners.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={b.image}
                      alt={b.headline}
                      referrerPolicy="no-referrer"
                      className="h-12 w-16 shrink-0 rounded-lg bg-[#F3F7FC] object-cover"
                    />
                    <div>
                      <span className="font-mono font-bold text-[#0052CC] uppercase">
                        {b.placement}
                      </span>
                      <p className="mt-0.5 font-display text-sm font-bold text-[#071D49]">
                        {b.headline}
                      </p>
                      <p className="line-clamp-1 text-[#5B6B82]">{b.subcopy}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingBanner(b)}
                      className="font-bold text-[#071D49] hover:text-[#0052CC]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteBannerAdmin(b.id);
                        notify('Banner deleted.');
                      }}
                      aria-label="Delete banner"
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {editingBanner && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveBannerAdmin(editingBanner);
                  setEditingBanner(null);
                  notify('Banner saved live.');
                }}
                className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs lg:col-span-5"
              >
                <h3 className="font-display text-base font-extrabold text-[#071D49]">
                  Edit Banner
                </h3>
                <select
                  value={editingBanner.placement}
                  onChange={(e) =>
                    setEditingBanner({
                      ...editingBanner,
                      placement: e.target.value as 'hero' | 'offer',
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-300 px-3"
                >
                  <option value="hero">Hero Slide</option>
                  <option value="offer">Promotional Offer Banner</option>
                </select>
                <input
                  type="text"
                  value={editingBanner.headline}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, headline: e.target.value })
                  }
                  placeholder="Headline"
                  className="h-9 w-full rounded-lg border border-slate-300 px-3"
                />
                <textarea
                  rows={3}
                  value={editingBanner.subcopy}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, subcopy: e.target.value })
                  }
                  placeholder="Subcopy"
                  className="w-full rounded-lg border border-slate-300 p-2.5"
                />
                <input
                  type="text"
                  value={editingBanner.ctaLabel}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, ctaLabel: e.target.value })
                  }
                  placeholder="CTA Label"
                  className="h-9 w-full rounded-lg border border-slate-300 px-3"
                />
                <div>
                  <label className="font-bold text-[#071D49]">Banner Image URL</label>
                  <input
                    type="text"
                    value={editingBanner.image}
                    onChange={(e) =>
                      setEditingBanner({ ...editingBanner, image: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                  />
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F3F7FC] px-3 py-1.5 font-semibold text-[#071D49] hover:border-[#0052CC]">
                    <Upload className="h-3.5 w-3.5 text-[#0052CC]" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Banner Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        void handleStorageUpload(e.target.files?.[0], 'banners', (url) =>
                          setEditingBanner((prev) => (prev ? { ...prev, image: url } : null))
                        )
                      }
                    />
                  </label>
                </div>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingBanner.active}
                    onChange={(e) =>
                      setEditingBanner({ ...editingBanner, active: e.target.checked })
                    }
                  />
                  <span>Active on Homepage</span>
                </label>
                <button
                  type="submit"
                  className="h-9 w-full rounded-lg bg-[#0052CC] font-bold text-white hover:bg-[#003D99]"
                >
                  Save Banner
                </button>
              </form>
            )}
          </div>
        )}

        {/* TESTIMONIALS TAB */}
        {tab === 'testimonials' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddTestimonial}
              className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs lg:col-span-4"
            >
              <h2 className="font-display text-base font-extrabold text-[#071D49]">
                Add Verified Testimonial
              </h2>
              <input
                type="text"
                required
                value={draftReview.author || ''}
                onChange={(e) => setDraftReview({ ...draftReview, author: e.target.value })}
                placeholder="Buyer / Organization Name *"
                className="h-9 w-full rounded-lg border border-slate-300 px-3"
              />
              <input
                type="text"
                value={draftReview.location || ''}
                onChange={(e) => setDraftReview({ ...draftReview, location: e.target.value })}
                placeholder="City / State"
                className="h-9 w-full rounded-lg border border-slate-300 px-3"
              />
              <input
                type="text"
                value={draftReview.productName || ''}
                onChange={(e) => setDraftReview({ ...draftReview, productName: e.target.value })}
                placeholder="Purchased Product"
                className="h-9 w-full rounded-lg border border-slate-300 px-3"
              />
              <select
                value={draftReview.rating || 5}
                onChange={(e) => setDraftReview({ ...draftReview, rating: Number(e.target.value) })}
                className="h-9 w-full rounded-lg border border-slate-300 px-3"
              >
                <option value={5}>5 Stars</option>
                <option value={4}>4 Stars</option>
                <option value={3}>3 Stars</option>
              </select>
              <textarea
                rows={3}
                required
                value={draftReview.comment || ''}
                onChange={(e) => setDraftReview({ ...draftReview, comment: e.target.value })}
                placeholder="Verified customer quote..."
                className="w-full rounded-lg border border-slate-300 p-2.5"
              />
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(draftReview.featured)}
                  onChange={(e) => setDraftReview({ ...draftReview, featured: e.target.checked })}
                />
                <span>Feature on Homepage</span>
              </label>
              <button
                type="submit"
                className="h-9 w-full rounded-lg bg-[#0052CC] font-bold text-white hover:bg-[#003D99]"
              >
                Publish Testimonial
              </button>
            </form>

            <div className="space-y-3 lg:col-span-8">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 text-xs"
                >
                  <div className="max-w-xl">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#071D49]">{rev.author}</span>
                      <span className="text-[#5B6B82]">· {rev.location}</span>
                      <span className="inline-flex items-center gap-0.5 text-[#0052CC]">
                        <Star className="h-3 w-3 fill-[#0052CC]" />
                        {rev.rating}
                      </span>
                    </div>
                    <p className="mt-1 text-[#17253D]">&ldquo;{rev.comment}&rdquo;</p>
                    <p className="mt-1 text-[11px] text-[#5B6B82]">{rev.productName}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await saveReviewAdmin({ ...rev, featured: !rev.featured });
                        notify('Updated homepage highlight status.');
                      }}
                      className={`rounded-md px-2.5 py-1 font-bold ${
                        rev.featured !== false
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {rev.featured !== false ? 'Featured' : 'Hidden on Home'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteReviewAdmin(rev.id);
                        notify('Testimonial removed.');
                      }}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ENQUIRIES TAB */}
        {tab === 'enquiries' && (
          <div className="mt-6 space-y-3">
            {enquiries.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-[#5B6B82]">
                No bulk RFQs or contact enquiries received yet.
              </div>
            ) : (
              enquiries.map((eq) => (
                <div
                  key={eq.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 text-xs"
                >
                  <div>
                    <p className="font-mono font-bold text-[#0052CC]">
                      {eq.id} · {eq.type}
                    </p>
                    <p className="mt-0.5 font-bold text-[#071D49]">
                      {eq.customerName} ({eq.phone}) {eq.companyName ? `· ${eq.companyName}` : ''}
                    </p>
                    <p className="mt-1 text-[#17253D]">{eq.notes}</p>
                  </div>
                  <select
                    value={eq.status}
                    onChange={async (e) => {
                      const next = e.target.value as SubmittedEnquiry['status'];
                      await updateEnquiryAdmin(eq.id, next);
                      setEnquiries((prev) =>
                        prev.map((x) => (x.id === eq.id ? { ...x, status: next } : x))
                      );
                      notify('Enquiry status updated.');
                    }}
                    className="h-8 rounded border border-slate-300 px-2"
                  >
                    {['Received', 'Quote Dispatched', 'In Discussion', 'Closed'].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              ))
            )}
          </div>
        )}

        {/* CUSTOMERS & SUBSCRIBERS TAB */}
        {tab === 'customers' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-display text-base font-extrabold text-[#071D49]">
                Registered Customers ({usersList.length})
              </h2>
              <div className="mt-3 divide-y divide-slate-100 text-xs">
                {usersList.map((u) => (
                  <div key={u.uid} className="py-2.5">
                    <p className="font-bold text-[#071D49]">{u.displayName}</p>
                    <p className="text-[#5B6B82]">
                      {u.email} {u.phone ? `· ${u.phone}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-display text-base font-extrabold text-[#071D49]">
                Newsletter Subscribers ({subscribers.length})
              </h2>
              <div className="mt-3 divide-y divide-slate-100 text-xs">
                {subscribers.map((s) => (
                  <div key={s.id} className="flex justify-between py-2.5">
                    <span className="font-semibold text-[#071D49]">{s.email}</span>
                    <span className="text-[#5B6B82]">{s.source}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS & SEO TAB */}
        {tab === 'settings' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveSettingsAdmin(editSettings);
              notify('Storefront, contact & SEO settings saved live.');
            }}
            className="mt-6 max-w-4xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-xs shadow-2xs"
          >
            <h2 className="font-display text-lg font-extrabold text-[#071D49]">
              Storefront, Announcement Bar, Tax &amp; Contact Settings
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="font-bold text-[#071D49]">Company / Brand Name</label>
                <input
                  type="text"
                  value={editSettings.companyName}
                  onChange={(e) =>
                    setEditSettings({ ...editSettings, companyName: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>
              <div>
                <label className="font-bold text-[#071D49]">GSTIN</label>
                <input
                  type="text"
                  value={editSettings.gstin}
                  onChange={(e) => setEditSettings({ ...editSettings, gstin: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-[#071D49]">Top Announcement Bar Text</label>
                <input
                  type="text"
                  value={editSettings.announcementText}
                  onChange={(e) =>
                    setEditSettings({ ...editSettings, announcementText: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-[#071D49]">Hero Headline</label>
                <input
                  type="text"
                  value={editSettings.heroTitle}
                  onChange={(e) =>
                    setEditSettings({ ...editSettings, heroTitle: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-[#071D49]">Hero Subtitle</label>
                <input
                  type="text"
                  value={editSettings.heroSubtitle}
                  onChange={(e) =>
                    setEditSettings({ ...editSettings, heroSubtitle: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>
              <div>
                <label className="font-bold text-[#071D49]">Support Phone</label>
                <input
                  type="text"
                  value={editSettings.phone}
                  onChange={(e) => setEditSettings({ ...editSettings, phone: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>
              <div>
                <label className="font-bold text-[#071D49]">Support Email</label>
                <input
                  type="email"
                  value={editSettings.email}
                  onChange={(e) => setEditSettings({ ...editSettings, email: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>
              <div>
                <label className="font-bold text-[#071D49]">GST Rate (%)</label>
                <input
                  type="number"
                  value={editSettings.gstRatePercent}
                  onChange={(e) =>
                    setEditSettings({
                      ...editSettings,
                      gstRatePercent: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>
              <div>
                <label className="font-bold text-[#071D49]">Free Shipping Threshold (₹)</label>
                <input
                  type="number"
                  value={editSettings.freeShippingThreshold}
                  onChange={(e) =>
                    setEditSettings({
                      ...editSettings,
                      freeShippingThreshold: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>
            </div>

            {/* SEO Management Block */}
            <div className="border-t border-slate-200 pt-5">
              <h3 className="font-display text-base font-extrabold text-[#071D49]">
                SEO &amp; OpenGraph Metadata Management
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-4">
                <div>
                  <label className="font-bold text-[#071D49]">Homepage SEO Meta Title</label>
                  <input
                    type="text"
                    value={editSettings.seoTitle || ''}
                    onChange={(e) =>
                      setEditSettings({ ...editSettings, seoTitle: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#071D49]">
                    Homepage SEO Meta Description
                  </label>
                  <textarea
                    rows={2}
                    value={editSettings.seoDescription || ''}
                    onChange={(e) =>
                      setEditSettings({ ...editSettings, seoDescription: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#071D49]">Default Social Share Image (OG)</label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      value={editSettings.ogImage || ''}
                      onChange={(e) =>
                        setEditSettings({ ...editSettings, ogImage: e.target.value })
                      }
                      className="h-9 flex-1 rounded-lg border border-slate-300 px-3"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F3F7FC] px-3 py-1.5 font-semibold text-[#071D49]">
                      <Upload className="h-3.5 w-3.5 text-[#0052CC]" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          void handleStorageUpload(e.target.files?.[0], 'seo', (url) =>
                            setEditSettings((prev) => ({ ...prev, ogImage: url }))
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-5 border-t border-slate-200 pt-4">
              <label className="flex items-center gap-2 font-semibold text-[#071D49]">
                <input
                  type="checkbox"
                  checked={editSettings.announcementEnabled}
                  onChange={(e) =>
                    setEditSettings({
                      ...editSettings,
                      announcementEnabled: e.target.checked,
                    })
                  }
                />
                <span>Show Announcement Bar</span>
              </label>
              <label className="flex items-center gap-2 font-semibold text-[#071D49]">
                <input
                  type="checkbox"
                  checked={editSettings.codEnabled}
                  onChange={(e) =>
                    setEditSettings({ ...editSettings, codEnabled: e.target.checked })
                  }
                />
                <span>Enable Cash on Delivery (COD)</span>
              </label>
            </div>

            <button
              type="submit"
              className="rounded-lg bg-[#0052CC] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#003D99]"
            >
              Save All Settings &amp; SEO
            </button>
          </form>
        )}
      </div>

      {/* Full Add/Edit Product Modal */}
      {productModalOpen && draftProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#071D49]/70 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-extrabold text-[#071D49]">
                {products.some((x) => x.id === draftProduct.id)
                  ? `Edit Product: ${draftProduct.sku}`
                  : 'Create New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="text-slate-400 hover:text-[#071D49]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModalProduct} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-bold text-[#071D49]">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={draftProduct.name}
                    onChange={(e) => setDraftProduct({ ...draftProduct, name: e.target.value })}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#071D49]">SKU *</label>
                  <input
                    type="text"
                    required
                    value={draftProduct.sku}
                    onChange={(e) => setDraftProduct({ ...draftProduct, sku: e.target.value })}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#071D49]">Category</label>
                  <select
                    value={draftProduct.categoryId}
                    onChange={(e) =>
                      setDraftProduct({
                        ...draftProduct,
                        categoryId: e.target.value as Product['categoryId'],
                      })
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#071D49]">Unit &amp; MOQ</label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={draftProduct.unit}
                      onChange={(e) => setDraftProduct({ ...draftProduct, unit: e.target.value })}
                      placeholder="Piece / Bay"
                      className="h-9 rounded-lg border border-slate-300 px-3"
                    />
                    <input
                      type="number"
                      min={1}
                      value={draftProduct.moq}
                      onChange={(e) =>
                        setDraftProduct({ ...draftProduct, moq: Math.max(1, Number(e.target.value)) })
                      }
                      placeholder="MOQ"
                      className="h-9 rounded-lg border border-slate-300 px-3"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-bold text-[#071D49]">Selling Price (₹) &amp; MRP</label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={draftProduct.price}
                      onChange={(e) =>
                        setDraftProduct({ ...draftProduct, price: Number(e.target.value) })
                      }
                      className="h-9 rounded-lg border border-slate-300 px-3"
                    />
                    <input
                      type="number"
                      value={draftProduct.originalPrice}
                      onChange={(e) =>
                        setDraftProduct({
                          ...draftProduct,
                          originalPrice: Number(e.target.value),
                        })
                      }
                      className="h-9 rounded-lg border border-slate-300 px-3"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-bold text-[#071D49]">Stock &amp; Quote Toggle</label>
                  <div className="mt-1 flex items-center gap-3">
                    <input
                      type="number"
                      value={draftProduct.stock}
                      onChange={(e) =>
                        setDraftProduct({ ...draftProduct, stock: Number(e.target.value) })
                      }
                      className="h-9 w-24 rounded-lg border border-slate-300 px-3"
                    />
                    <label className="flex items-center gap-1.5 font-semibold text-[#071D49]">
                      <input
                        type="checkbox"
                        checked={Boolean(draftProduct.priceOnRequest)}
                        onChange={(e) =>
                          setDraftProduct({ ...draftProduct, priceOnRequest: e.target.checked })
                        }
                      />
                      <span>Price on Request (Get Quote)</span>
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold text-[#071D49]">Product Summary</label>
                <textarea
                  rows={2}
                  value={draftProduct.summary}
                  onChange={(e) => setDraftProduct({ ...draftProduct, summary: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-bold text-[#071D49]">
                    Available Sizes (comma separated)
                  </label>
                  <input
                    type="text"
                    value={sizesInput}
                    onChange={(e) => setSizesInput(e.target.value)}
                    placeholder="e.g. 1500 x 750 mm, 1800 x 900 mm"
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#071D49]">Primary Material</label>
                  <input
                    type="text"
                    value={draftProduct.specs.material}
                    onChange={(e) =>
                      setDraftProduct({
                        ...draftProduct,
                        specs: { ...draftProduct.specs, material: e.target.value },
                      })
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#071D49]">
                  Main Product Image URL or Firebase Upload
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={draftProduct.image}
                    onChange={(e) => setDraftProduct({ ...draftProduct, image: e.target.value })}
                    className="h-9 flex-1 rounded-lg border border-slate-300 px-3"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F3F7FC] px-3 py-1.5 font-bold text-[#071D49] hover:border-[#0052CC]">
                    <Upload className="h-3.5 w-3.5 text-[#0052CC]" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        void handleStorageUpload(e.target.files?.[0], 'products', (url) =>
                          setDraftProduct((prev) =>
                            prev ? { ...prev, image: url } : null
                          )
                        )
                      }
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="font-bold text-[#071D49]">
                  Gallery URLs (comma separated)
                </label>
                <input
                  type="text"
                  value={galleryInput}
                  onChange={(e) => setGalleryInput(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(draftProduct.featured)}
                    onChange={(e) =>
                      setDraftProduct({ ...draftProduct, featured: e.target.checked })
                    }
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(draftProduct.isBestSeller)}
                    onChange={(e) =>
                      setDraftProduct({ ...draftProduct, isBestSeller: e.target.checked })
                    }
                  />
                  <span>Best Seller</span>
                </label>
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(draftProduct.isNewArrival)}
                    onChange={(e) =>
                      setDraftProduct({ ...draftProduct, isNewArrival: e.target.checked })
                    }
                  />
                  <span>New Arrival</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-bold text-[#071D49]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0052CC] px-5 py-2 font-bold text-white hover:bg-[#003D99]"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
