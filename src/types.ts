export type PageRoute =
  | 'home'
  | 'shop'
  | 'category'
  | 'collections'
  | 'product'
  | 'checkout'
  | 'account'
  | 'admin'
  | 'corporate-solutions'
  | 'bulk-orders'
  | 'dealer-enquiry'
  | 'about'
  | 'contact'
  | 'faq'
  | 'privacy-policy'
  | 'terms'
  | 'shipping-policy'
  | 'return-policy'
  | 'warranty-policy'
  | 'bulk-policy';

export type CategoryId =
  | 'all'
  | 'file-cabinets'
  | 'staff-lockers'
  | 'storage-lockers'
  | 'storage-racks'
  | 'office-almirah'
  | 'office-chairs'
  | 'office-tables'
  | 'modular-workstations'
  | 'laboratory-furniture'
  | 'hospital-furniture'
  | 'mobile-compactors'
  | 'industrial-storage-solutions'
  | 'executive-chairs'
  | 'ergonomic-chairs'
  | 'revolving-chairs'
  | 'visitor-chairs'
  | 'conference-chairs'
  | 'computer-tables'
  | 'executive-tables'
  | 'metal-file-cabinets'
  | 'steel-almirah'
  | 'metal-lockers'
  | 'office-storage-cabinets'
  | 'conference-room-furniture'
  | 'reception-furniture'
  | 'office-accessories';

export interface ProductFinish {
  name: string;
  swatch: string;
}

export interface ProductSpec {
  dimensions: string;
  material: string;
  finishType: string;
  loadCapacity: string;
  lockType: string;
  warranty: string;
  leadTime: string;
  weight?: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  subCategory: string;
  brand: string;
  price: number;
  originalPrice: number;
  priceOnRequest?: boolean;
  availableSizes?: string[];
  unit: string;
  moq: number;
  stock: number;
  inStock: boolean;
  featured?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  image: string;
  galleryImages?: string[];
  summary: string;
  highlights: string[];
  finishes: ProductFinish[];
  specs: ProductSpec;
  rating: number;
  reviewCount: number;
  tag?: string;
  deleted?: boolean;
}

export interface CategoryGroup {
  id: Exclude<CategoryId, 'all'>;
  slug: Exclude<CategoryId, 'all'>;
  name: string;
  shortLabel: string;
  parentGroup: 'Seating' | 'Tables & Desks' | 'Storage & Filing' | 'Commercial Spaces';
  description: string;
  bannerImage: string;
  subItems: string[];
  displayOrder: number;
  active: boolean;
}

export interface QuoteCartItem {
  product: Product;
  quantity: number;
  selectedFinish: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  companyName?: string;
  gstin?: string;
  addresses: SavedAddress[];
  role: 'customer' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'CancelRequested'
  | 'Cancelled'
  | 'Refunded';

export type PaymentMethod = 'UPI' | 'Card' | 'NetBanking' | 'COD' | 'RazorpayTest';
export type PaymentStatus = 'Pending' | 'Paid' | 'TestPaid' | 'Failed' | 'Refunded';

export interface OrderLineItem {
  productId: string;
  sku: string;
  name: string;
  image: string;
  quantity: number;
  unitPrice: number;
  finish: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  companyName?: string;
  gstin?: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: OrderLineItem[];
  couponCode?: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  gstAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  trackingNote?: string;
  trackingNumber?: string;
  cancelReason?: string;
  createdAtText?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  userId: string;
  gateway: 'Razorpay' | 'RazorpayTestMode' | 'COD';
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  amount: number;
  currency: 'INR';
  status: PaymentStatus;
  method?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CouponCode {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  active: boolean;
}

export interface StoreBanner {
  id: string;
  placement: 'hero' | 'offer';
  kicker?: string;
  headline: string;
  subcopy: string;
  ctaLabel: string;
  categoryId?: string;
  productId?: string;
  image: string;
  badgeText?: string;
  displayOrder: number;
  active: boolean;
}

export interface StoreSettings {
  companyName: string;
  tagline: string;
  announcementEnabled: boolean;
  announcementText: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  cityPostal: string;
  gstin: string;
  gstRatePercent: number;
  freeShippingThreshold: number;
  flatShippingFee: number;
  codEnabled: boolean;
  heroTitle: string;
  heroSubtitle: string;
  whyChooseIntro: string;
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
}

export interface SubmittedEnquiry {
  id: string;
  userId?: string;
  type: 'bulk-quote' | 'contact' | 'quick-callback';
  createdAtText: string;
  customerName: string;
  companyName: string;
  phone: string;
  email: string;
  city: string;
  gstin: string;
  estimatedQty?: number;
  budgetRange?: string;
  notes: string;
  items: {
    sku: string;
    name: string;
    quantity: number;
    unitPrice: number;
    finish: string;
  }[];
  totalEstimated: number;
  status: 'Received' | 'Quote Dispatched' | 'In Discussion' | 'Closed';
}

export interface CustomerReview {
  id: string;
  userId?: string;
  productId: string;
  productName: string;
  author: string;
  location: string;
  date: string;
  rating: number;
  comment: string;
  verifiedBuyer: boolean;
  featured?: boolean;
}

export interface NewsletterRecord {
  id: string;
  userId: string;
  email: string;
  source: string;
  createdAt?: unknown;
}

export interface EstimatorPreset {
  id: string;
  title: string;
  subtitle: string;
  items: { productId: string; quantity: number }[];
}
