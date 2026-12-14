import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_COUPONS,
  DEFAULT_SETTINGS,
  INITIAL_REVIEWS,
  PRODUCTS as DEFAULT_PRODUCTS,
} from '../data/catalog';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  CategoryGroup,
  CouponCode,
  CustomerReview,
  NewsletterRecord,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  Product,
  QuoteCartItem,
  StoreBanner,
  StoreSettings,
  SubmittedEnquiry,
  UserProfile,
} from '../types';

const GUEST_CART_KEY = 'cc_quote_cart_v2';
const GUEST_WISHLIST_KEY = 'cc_wishlist_v2';
const RECENT_VIEWED_KEY = 'cc_recently_viewed_v1';

interface StoreContextValue {
  authReady: boolean;
  user: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  authBusy: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<User>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  sendPasswordReset: (email: string) => Promise<void>;
  changeUserPassword: (newPassword: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthVerification: () => Promise<boolean>;
  signOutUser: () => Promise<void>;

  products: Product[];
  categories: CategoryGroup[];
  banners: StoreBanner[];
  coupons: CouponCode[];
  reviews: CustomerReview[];
  settings: StoreSettings;
  storeLoading: boolean;

  cartItems: QuoteCartItem[];
  wishlistIds: string[];
  recentlyViewedIds: string[];
  recordViewedProduct: (productId: string) => void;
  addToCart: (product: Product, qty?: number, finish?: string) => void;
  loadPresetToCart: (entries: { product: Product; quantity: number }[]) => void;
  updateCartQty: (productId: string, finish: string, delta: number) => void;
  removeCartItem: (productId: string, finish: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;

  userOrders: OrderRecord[];
  userEnquiries: SubmittedEnquiry[];
  refreshUserRecords: () => Promise<void>;
  updateUserProfile: (patch: {
    displayName: string;
    phone?: string;
    companyName?: string;
    gstin?: string;
    addresses?: UserProfile['addresses'];
  }) => Promise<void>;

  placeOrder: (payload: {
    customerName: string;
    email: string;
    phone: string;
    companyName?: string;
    gstin?: string;
    shippingAddress: OrderRecord['shippingAddress'];
    couponCode?: string;
    discountAmount: number;
    shippingFee: number;
    gstAmount: number;
    subtotal: number;
    totalAmount: number;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    gateway: PaymentRecord['gateway'];
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
  }) => Promise<OrderRecord>;

  requestOrderCancel: (orderId: string, reason: string) => Promise<void>;
  submitEnquiry: (payload: {
    type: SubmittedEnquiry['type'];
    customerName: string;
    companyName?: string;
    phone: string;
    email?: string;
    city?: string;
    gstin?: string;
    estimatedQty?: number;
    budgetRange?: string;
    notes: string;
    items?: SubmittedEnquiry['items'];
    totalEstimated?: number;
  }) => Promise<SubmittedEnquiry>;
  submitReview: (payload: {
    productId: string;
    productName: string;
    author: string;
    location: string;
    rating: number;
    comment: string;
  }) => Promise<CustomerReview>;
  subscribeNewsletter: (email: string, source?: string) => Promise<void>;

  // Admin Operations
  saveProductAdmin: (product: Product) => Promise<void>;
  deleteProductAdmin: (productId: string) => Promise<void>;
  saveCategoryAdmin: (category: CategoryGroup) => Promise<void>;
  deleteCategoryAdmin: (categoryId: string) => Promise<void>;
  saveCouponAdmin: (coupon: CouponCode) => Promise<void>;
  deleteCouponAdmin: (couponId: string) => Promise<void>;
  saveBannerAdmin: (banner: StoreBanner) => Promise<void>;
  deleteBannerAdmin: (bannerId: string) => Promise<void>;
  saveReviewAdmin: (review: CustomerReview) => Promise<void>;
  deleteReviewAdmin: (reviewId: string) => Promise<void>;
  saveSettingsAdmin: (nextSettings: StoreSettings) => Promise<void>;
  updateOrderAdmin: (
    orderId: string,
    patch: {
      status: OrderStatus;
      paymentStatus: PaymentStatus;
      trackingNote?: string;
      trackingNumber?: string;
    }
  ) => Promise<void>;
  updateEnquiryAdmin: (
    enquiryId: string,
    status: SubmittedEnquiry['status'],
    notes?: string
  ) => Promise<void>;
  loadAdminDashboardData: () => Promise<{
    orders: OrderRecord[];
    users: UserProfile[];
    enquiries: SubmittedEnquiry[];
    subscribers: NewsletterRecord[];
    payments: PaymentRecord[];
  }>;
  syncCatalogToCloudAdmin: () => Promise<number>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function makeValidDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function formatShortDate(): string {
  return new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function clampStr(val: string | undefined, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [categories, setCategories] = useState<CategoryGroup[]>(DEFAULT_CATEGORIES);
  const [banners, setBanners] = useState<StoreBanner[]>(DEFAULT_BANNERS);
  const [coupons, setCoupons] = useState<CouponCode[]>(DEFAULT_COUPONS);
  const [reviews, setReviews] = useState<CustomerReview[]>(INITIAL_REVIEWS);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [storeLoading, setStoreLoading] = useState(true);

  const [cartItems, setCartItems] = useState<QuoteCartItem[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      return raw ? (JSON.parse(raw) as QuoteCartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_VIEWED_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [userOrders, setUserOrders] = useState<OrderRecord[]>([]);
  const [userEnquiries, setUserEnquiries] = useState<SubmittedEnquiry[]>([]);

  // Load public storefront data (catalog overrides, categories, banners, coupons, reviews, settings)
  const loadPublicStoreData = async () => {
    setStoreLoading(true);
    try {
      const [prodSnap, catSnap, banSnap, coupSnap, revSnap, setSnap] = await Promise.all([
        getDocs(query(collection(db, 'products'), limit(80))),
        getDocs(query(collection(db, 'categories'), limit(40))),
        getDocs(query(collection(db, 'banners'), limit(20))),
        getDocs(query(collection(db, 'coupons'), limit(20))),
        getDocs(query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(60))),
        getDoc(doc(db, 'settings', 'storefront')),
      ]);

      const isLegacyAsset = (url?: string) =>
        !url || url.startsWith('/src/assets/images/') || url.startsWith('/images/products/');

      if (!prodSnap.empty) {
        const mergedMap = new Map<string, Product>();
        DEFAULT_PRODUCTS.forEach((p) => mergedMap.set(p.id, p));
        prodSnap.forEach((d) => {
          const data = d.data() as Product;
          if (data.deleted) {
            mergedMap.delete(d.id);
          } else {
            const fallback = mergedMap.get(d.id);
            const cleanImage =
              fallback && isLegacyAsset(data.image) ? fallback.image : data.image;
            const cleanGallery =
              fallback &&
              (!data.galleryImages?.length || data.galleryImages.every(isLegacyAsset))
                ? fallback.galleryImages
                : data.galleryImages;
            mergedMap.set(d.id, {
              ...data,
              id: d.id,
              image: cleanImage,
              galleryImages: cleanGallery,
            });
          }
        });
        setProducts(Array.from(mergedMap.values()));
      }

      if (!catSnap.empty) {
        const mergedCats = new Map<string, CategoryGroup>();
        DEFAULT_CATEGORIES.forEach((c) => mergedCats.set(c.id, c));
        catSnap.forEach((d) => {
          const data = d.data() as CategoryGroup;
          const fallback = mergedCats.get(d.id);
          const cleanBanner =
            fallback && isLegacyAsset(data.bannerImage) ? fallback.bannerImage : data.bannerImage;
          mergedCats.set(d.id, {
            ...data,
            id: d.id as CategoryGroup['id'],
            bannerImage: cleanBanner,
          });
        });
        setCategories(
          Array.from(mergedCats.values()).sort((a, b) => a.displayOrder - b.displayOrder)
        );
      }

      if (!banSnap.empty) {
        const mergedBans = new Map<string, StoreBanner>();
        DEFAULT_BANNERS.forEach((b) => mergedBans.set(b.id, b));
        banSnap.forEach((d) => {
          const data = d.data() as StoreBanner;
          const fallback = mergedBans.get(d.id);
          const cleanImg = fallback && isLegacyAsset(data.image) ? fallback.image : data.image;
          mergedBans.set(d.id, { ...data, id: d.id, image: cleanImg });
        });
        setBanners(
          Array.from(mergedBans.values()).sort((a, b) => a.displayOrder - b.displayOrder)
        );
      }

      if (!coupSnap.empty) {
        const mergedCoupons = new Map<string, CouponCode>();
        DEFAULT_COUPONS.forEach((c) => mergedCoupons.set(c.id, c));
        coupSnap.forEach((d) => {
          const data = d.data() as CouponCode;
          mergedCoupons.set(d.id, { ...data, id: d.id });
        });
        setCoupons(Array.from(mergedCoupons.values()));
      }

      if (!revSnap.empty) {
        const cloudReviews: CustomerReview[] = revSnap.docs.map((d) => {
          const r = d.data() as CustomerReview;
          return { ...r, id: d.id };
        });
        const existingIds = new Set(cloudReviews.map((r) => r.id));
        const combined = [
          ...cloudReviews,
          ...INITIAL_REVIEWS.filter((r) => !existingIds.has(r.id)),
        ];
        setReviews(combined);
      }

      if (setSnap.exists()) {
        const remote = setSnap.data() as StoreSettings;
        setSettings({
          ...DEFAULT_SETTINGS,
          ...remote,
          heroTitle:
            remote.heroTitle === 'DESIGNED TO INSPIRE. BUILT TO PERFORM.'
              ? DEFAULT_SETTINGS.heroTitle
              : remote.heroTitle || DEFAULT_SETTINGS.heroTitle,
        });
      }
    } catch (err) {
      console.warn('Using bundled catalog fallback due to store read error:', err);
    } finally {
      setStoreLoading(false);
    }
  };

  useEffect(() => {
    void loadPublicStoreData();
  }, []);

  // Auth listener + user profile / cloud cart / wishlist sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setUserProfile(null);
        setIsAdmin(false);
        setUserOrders([]);
        setUserEnquiries([]);
        setAuthReady(true);
        return;
      }

      const uid = firebaseUser.uid;
      try {
        // Check admin grant
        let adminGrant =
          Boolean(firebaseUser.emailVerified) &&
          firebaseUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
        if (!adminGrant && firebaseUser.emailVerified) {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', uid));
            if (adminDoc.exists()) {
              adminGrant = true;
            }
          } catch {
            // Non-admin user simply ignores admins collection lookup
          }
        }
        setIsAdmin(adminGrant);

        if (!firebaseUser.emailVerified) {
          setUserProfile({
            uid,
            displayName: clampStr(firebaseUser.displayName || 'Customer', 120),
            email: clampStr(firebaseUser.email || '', 160),
            phone: '',
            companyName: '',
            gstin: '',
            addresses: [],
            role: 'customer',
          });
          setAuthReady(true);
          return;
        }

        // Load or create user profile
        const userRef = doc(db, 'users', uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid,
            displayName: clampStr(firebaseUser.displayName || 'Customer', 120),
            email: clampStr(firebaseUser.email || '', 160),
            phone: '',
            companyName: '',
            gstin: '',
            addresses: [],
            role: 'customer',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          setUserProfile(newProfile);
        }

        // Sync guest cart with Firestore cart/{uid}
        const cartRef = doc(db, 'cart', uid);
        const cartSnap = await getDoc(cartRef);
        const localGuestCart: QuoteCartItem[] = (() => {
          try {
            const raw = localStorage.getItem(GUEST_CART_KEY);
            return raw ? (JSON.parse(raw) as QuoteCartItem[]) : [];
          } catch {
            return [];
          }
        })();

        if (cartSnap.exists()) {
          const cloudItems = (cartSnap.data().items || []) as QuoteCartItem[];
          const merged = [...cloudItems];
          localGuestCart.forEach((guestItem) => {
            const idx = merged.findIndex(
              (c) =>
                c.product.id === guestItem.product.id &&
                c.selectedFinish === guestItem.selectedFinish
            );
            if (idx >= 0) {
              merged[idx] = {
                ...merged[idx],
                quantity: merged[idx].quantity + guestItem.quantity,
              };
            } else if (merged.length < 30) {
              merged.push(guestItem);
            }
          });
          setCartItems(merged);
          if (localGuestCart.length > 0) {
            await setDoc(cartRef, {
              userId: uid,
              items: merged.slice(0, 30),
              updatedAt: serverTimestamp(),
            });
            localStorage.removeItem(GUEST_CART_KEY);
          }
        } else if (localGuestCart.length > 0) {
          await setDoc(cartRef, {
            userId: uid,
            items: localGuestCart.slice(0, 30),
            updatedAt: serverTimestamp(),
          });
          localStorage.removeItem(GUEST_CART_KEY);
        }

        // Sync wishlist/{uid}
        const wishRef = doc(db, 'wishlist', uid);
        const wishSnap = await getDoc(wishRef);
        const localGuestWish: string[] = (() => {
          try {
            const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
            return raw ? (JSON.parse(raw) as string[]) : [];
          } catch {
            return [];
          }
        })();
        if (wishSnap.exists()) {
          const mergedWish = Array.from(
            new Set([...((wishSnap.data().productIds as string[]) || []), ...localGuestWish])
          ).slice(0, 50);
          setWishlistIds(mergedWish);
          if (localGuestWish.length > 0) {
            await setDoc(wishRef, {
              userId: uid,
              productIds: mergedWish,
              updatedAt: serverTimestamp(),
            });
            localStorage.removeItem(GUEST_WISHLIST_KEY);
          }
        } else if (localGuestWish.length > 0) {
          await setDoc(wishRef, {
            userId: uid,
            productIds: localGuestWish.slice(0, 50),
            updatedAt: serverTimestamp(),
          });
          localStorage.removeItem(GUEST_WISHLIST_KEY);
        }

        // Load user orders & enquiries
        await fetchUserOrdersAndEnquiries(uid);
      } catch (err) {
        console.error('Auth sync error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const fetchUserOrdersAndEnquiries = async (uid: string) => {
    try {
      const [ordSnap, enqSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'enquiries'), where('userId', '==', uid), limit(50))),
      ]);
      const loadedOrders = ordSnap.docs.map((d) => ({ ...(d.data() as OrderRecord), id: d.id }));
      loadedOrders.sort((a, b) => (b.orderNumber > a.orderNumber ? 1 : -1));
      setUserOrders(loadedOrders);

      const loadedEnqs = enqSnap.docs.map((d) => ({
        ...(d.data() as SubmittedEnquiry),
        id: d.id,
      }));
      setUserEnquiries(loadedEnqs);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'orders');
    }
  };

  const refreshUserRecords = async () => {
    if (!user) return;
    await fetchUserOrdersAndEnquiries(user.uid);
  };

  // Persist cart changes
  const persistCart = async (nextItems: QuoteCartItem[]) => {
    const bounded = nextItems.slice(0, 30);
    if (!user || !user.emailVerified) {
      try {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(bounded));
      } catch {
        // ignore storage limits
      }
      return;
    }
    try {
      const compactItems = bounded.map((item) => ({
        quantity: item.quantity,
        selectedFinish: clampStr(item.selectedFinish, 80),
        product: {
          id: item.product.id,
          sku: item.product.sku,
          name: item.product.name,
          categoryId: item.product.categoryId,
          categoryLabel: item.product.categoryLabel,
          subCategory: item.product.subCategory,
          brand: item.product.brand,
          price: item.product.price,
          originalPrice: item.product.originalPrice,
          unit: item.product.unit,
          moq: item.product.moq,
          stock: item.product.stock,
          inStock: item.product.inStock,
          image: item.product.image,
          summary: clampStr(item.product.summary, 240),
          highlights: item.product.highlights.slice(0, 3),
          finishes: item.product.finishes.slice(0, 4),
          specs: item.product.specs,
          rating: item.product.rating,
          reviewCount: item.product.reviewCount,
        },
      }));
      await setDoc(doc(db, 'cart', user.uid), {
        userId: user.uid,
        items: compactItems,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `cart/${user.uid}`);
    }
  };

  const persistWishlist = async (nextIds: string[]) => {
    const bounded = nextIds.slice(0, 50);
    if (!user || !user.emailVerified) {
      try {
        localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(bounded));
      } catch {
        // ignore storage limits
      }
      return;
    }
    try {
      await setDoc(doc(db, 'wishlist', user.uid), {
        userId: user.uid,
        productIds: bounded,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `wishlist/${user.uid}`);
    }
  };

  const addToCart = (
    product: Product,
    quantity: number = product.moq || 1,
    finish: string = product.finishes[0]?.name || 'Standard Finish'
  ) => {
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === product.id && i.selectedFinish === finish
      );
      let next: QuoteCartItem[];
      if (idx >= 0) {
        next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
      } else {
        next = [...prev, { product, quantity, selectedFinish: finish }];
      }
      void persistCart(next);
      return next;
    });
  };

  const loadPresetToCart = (entries: { product: Product; quantity: number }[]) => {
    setCartItems((prev) => {
      const next = [...prev];
      entries.forEach(({ product, quantity }) => {
        const finish = product.finishes[0]?.name || 'Standard Finish';
        const idx = next.findIndex(
          (i) => i.product.id === product.id && i.selectedFinish === finish
        );
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        } else {
          next.push({ product, quantity, selectedFinish: finish });
        }
      });
      void persistCart(next);
      return next;
    });
  };

  const updateCartQty = (productId: string, finish: string, delta: number) => {
    setCartItems((prev) => {
      const next = prev
        .map((i) => {
          if (i.product.id === productId && i.selectedFinish === finish) {
            const q = i.quantity + delta;
            return q > 0 ? { ...i, quantity: q } : null;
          }
          return i;
        })
        .filter((i): i is QuoteCartItem => i !== null);
      void persistCart(next);
      return next;
    });
  };

  const removeCartItem = (productId: string, finish: string) => {
    setCartItems((prev) => {
      const next = prev.filter(
        (i) => !(i.product.id === productId && i.selectedFinish === finish)
      );
      void persistCart(next);
      return next;
    });
  };

  const clearCart = () => {
    setCartItems([]);
    void persistCart([]);
  };

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      void persistWishlist(next);
      return next;
    });
  };

  const recordViewedProduct = (productId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const signInWithGoogle = async (): Promise<User | null> => {
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } finally {
      setAuthBusy(false);
    }
  };

  const signUpWithEmail = async (
    name: string,
    email: string,
    password: string
  ): Promise<User> => {
    setAuthBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: clampStr(name, 120) });
      }
      await sendEmailVerification(cred.user);
      setUser({ ...cred.user } as User);
      return cred.user;
    } finally {
      setAuthBusy(false);
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<User> => {
    setAuthBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      return cred.user;
    } finally {
      setAuthBusy(false);
    }
  };

  const sendPasswordReset = async (email: string): Promise<void> => {
    setAuthBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } finally {
      setAuthBusy(false);
    }
  };

  const changeUserPassword = async (newPassword: string): Promise<void> => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    await updatePassword(auth.currentUser, newPassword);
  };

  const resendVerificationEmail = async (): Promise<void> => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    await sendEmailVerification(auth.currentUser);
  };

  const refreshAuthVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const verified = Boolean(auth.currentUser.emailVerified);
    setUser(auth.currentUser);
    if (verified) {
      await fetchUserOrdersAndEnquiries(auth.currentUser.uid);
    }
    return verified;
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  const updateUserProfile = async (patch: {
    displayName: string;
    phone?: string;
    companyName?: string;
    gstin?: string;
    addresses?: UserProfile['addresses'];
  }) => {
    if (!user) throw new Error('Please sign in first.');
    if (!user.emailVerified) {
      throw new Error('Please verify your email address first (check your inbox or use Google Sign-In).');
    }
    const path = `users/${user.uid}`;
    try {
      const payload = {
        displayName: clampStr(patch.displayName || userProfile?.displayName || 'Customer', 120),
        phone: clampStr(patch.phone, 30),
        companyName: clampStr(patch.companyName, 140),
        gstin: clampStr(patch.gstin, 20),
        addresses: (patch.addresses ?? userProfile?.addresses ?? []).slice(0, 10),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(doc(db, 'users', user.uid), payload);
      setUserProfile((prev) => (prev ? { ...prev, ...payload } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const placeOrder = async (payload: {
    customerName: string;
    email: string;
    phone: string;
    companyName?: string;
    gstin?: string;
    shippingAddress: OrderRecord['shippingAddress'];
    couponCode?: string;
    discountAmount: number;
    shippingFee: number;
    gstAmount: number;
    subtotal: number;
    totalAmount: number;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    gateway: PaymentRecord['gateway'];
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
  }): Promise<OrderRecord> => {
    if (!user) throw new Error('Authentication required to place order.');
    if (!user.emailVerified) {
      throw new Error('Please verify your email address first before placing an order.');
    }
    const orderId = makeValidDocId('ord');
    const orderNumber = `CC-${new Date().getFullYear()}-${String(
      Math.floor(10000 + Math.random() * 89999)
    )}`;
    const initialStatus: OrderStatus =
      payload.paymentStatus === 'Paid' || payload.paymentStatus === 'TestPaid'
        ? 'Confirmed'
        : 'Pending';

    const orderItems = cartItems.slice(0, 40).map((ci) => ({
      productId: ci.product.id,
      sku: ci.product.sku,
      name: clampStr(ci.product.name, 140),
      image: clampStr(ci.product.image, 300),
      quantity: ci.quantity,
      unitPrice: ci.product.price,
      finish: clampStr(ci.selectedFinish, 80),
    }));

    const docPayload = {
      id: orderId,
      orderNumber,
      userId: user.uid,
      customerName: clampStr(payload.customerName, 120),
      email: clampStr(payload.email, 160),
      phone: clampStr(payload.phone, 30),
      companyName: clampStr(payload.companyName, 140),
      gstin: clampStr(payload.gstin, 20),
      shippingAddress: {
        line1: clampStr(payload.shippingAddress.line1, 160),
        line2: clampStr(payload.shippingAddress.line2, 160),
        city: clampStr(payload.shippingAddress.city, 80),
        state: clampStr(payload.shippingAddress.state, 80),
        pincode: clampStr(payload.shippingAddress.pincode, 12),
      },
      items: orderItems,
      couponCode: clampStr(payload.couponCode, 40),
      subtotal: Math.max(0, Math.round(payload.subtotal)),
      discountAmount: Math.max(0, Math.round(payload.discountAmount)),
      shippingFee: Math.max(0, Math.round(payload.shippingFee)),
      gstAmount: Math.max(0, Math.round(payload.gstAmount)),
      totalAmount: Math.max(0, Math.round(payload.totalAmount)),
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentStatus,
      status: initialStatus,
      trackingNote:
        initialStatus === 'Confirmed'
          ? 'Order confirmed at New Delhi dispatch hub.'
          : 'Order received and awaiting dispatch confirmation.',
      trackingNumber: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'orders', orderId), docPayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
    }

    // Create linked payment audit record AFTER order exists
    const paymentId = makeValidDocId('pay');
    try {
      await setDoc(doc(db, 'payments', paymentId), {
        id: paymentId,
        orderId,
        userId: user.uid,
        gateway: payload.gateway,
        gatewayOrderId: clampStr(payload.gatewayOrderId || orderNumber, 120),
        gatewayPaymentId: clampStr(payload.gatewayPaymentId || 'COD_PENDING', 120),
        amount: Math.max(0, Math.round(payload.totalAmount)),
        currency: 'INR',
        status: payload.paymentStatus,
        method: clampStr(payload.paymentMethod, 40),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `payments/${paymentId}`);
    }

    const clientOrder: OrderRecord = {
      ...docPayload,
      createdAtText: formatShortDate(),
    };
    setUserOrders((prev) => [clientOrder, ...prev]);
    clearCart();
    return clientOrder;
  };

  const requestOrderCancel = async (orderId: string, reason: string) => {
    if (!user) throw new Error('Authentication required.');
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'CancelRequested',
        cancelReason: clampStr(reason || 'Requested by customer', 300),
        updatedAt: serverTimestamp(),
      });
      setUserOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: 'CancelRequested', cancelReason: reason } : o
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const submitEnquiry = async (payload: {
    type: SubmittedEnquiry['type'];
    customerName: string;
    companyName?: string;
    phone: string;
    email?: string;
    city?: string;
    gstin?: string;
    estimatedQty?: number;
    budgetRange?: string;
    notes: string;
    items?: SubmittedEnquiry['items'];
    totalEstimated?: number;
  }): Promise<SubmittedEnquiry> => {
    if (!user) throw new Error('Please sign in first to submit your enquiry.');
    if (!user.emailVerified) {
      throw new Error('Please verify your email address via the link sent to your inbox first.');
    }
    const enquiryId = makeValidDocId('inq');
    const docPayload = {
      id: enquiryId,
      userId: user.uid,
      type: payload.type,
      customerName: clampStr(payload.customerName, 120),
      companyName: clampStr(payload.companyName, 140),
      phone: clampStr(payload.phone, 30),
      email: clampStr(payload.email || user.email || '', 160),
      city: clampStr(payload.city, 80),
      gstin: clampStr(payload.gstin, 20),
      estimatedQty: Math.max(0, Number(payload.estimatedQty || 0)),
      budgetRange: clampStr(payload.budgetRange, 60),
      notes: clampStr(payload.notes, 1200),
      items: (payload.items || []).slice(0, 30),
      totalEstimated: Math.max(0, Math.round(Number(payload.totalEstimated || 0))),
      status: 'Received' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'enquiries', enquiryId), docPayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `enquiries/${enquiryId}`);
    }

    const record: SubmittedEnquiry = {
      ...docPayload,
      createdAtText: formatShortDate(),
    };
    setUserEnquiries((prev) => [record, ...prev]);
    return record;
  };

  const submitReview = async (payload: {
    productId: string;
    productName: string;
    author: string;
    location: string;
    rating: number;
    comment: string;
  }): Promise<CustomerReview> => {
    if (!user) throw new Error('Please sign in first to post a verified review.');
    if (!user.emailVerified) {
      throw new Error('Please verify your email address before posting a review.');
    }
    const reviewId = makeValidDocId('rev');
    const dateStr = formatShortDate();
    const docPayload = {
      id: reviewId,
      userId: user.uid,
      productId: clampStr(payload.productId, 128),
      productName: clampStr(payload.productName, 180),
      author: clampStr(payload.author, 100),
      location: clampStr(payload.location || 'India', 100),
      rating: Math.min(5, Math.max(1, Math.round(payload.rating))),
      comment: clampStr(payload.comment, 1000),
      verifiedBuyer: true,
      featured: false,
      date: dateStr,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'reviews', reviewId), docPayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reviews/${reviewId}`);
    }
    const clientRev: CustomerReview = { ...docPayload };
    setReviews((prev) => [clientRev, ...prev]);
    return clientRev;
  };

  const subscribeNewsletter = async (email: string, source: string = 'footer') => {
    if (!user) throw new Error('Please sign in first to subscribe.');
    if (!user.emailVerified) {
      throw new Error('Please verify your email address before subscribing.');
    }
    const id = makeValidDocId('sub');
    const payload = {
      id,
      userId: user.uid,
      email: clampStr(email.toLowerCase(), 160),
      source: clampStr(source, 60),
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'newsletter', id), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `newsletter/${id}`);
    }
  };

  // --- ADMIN OPERATIONS ---
  const saveProductAdmin = async (product: Product) => {
    if (!isAdmin) throw new Error('Admin access required.');
    const ref = doc(db, 'products', product.id);
    const existing = await getDoc(ref);
    const basePayload = {
      id: clampStr(product.id, 128),
      sku: clampStr(product.sku, 60),
      name: clampStr(product.name, 180),
      categoryId: clampStr(product.categoryId, 128),
      categoryLabel: clampStr(product.categoryLabel, 120),
      subCategory: clampStr(product.subCategory, 120),
      brand: clampStr(product.brand || 'Creature Comforts', 80),
      price: Math.max(0, Number(product.price)),
      originalPrice: Math.max(0, Number(product.originalPrice || product.price)),
      priceOnRequest: Boolean(product.priceOnRequest),
      availableSizes: (product.availableSizes || []).slice(0, 12),
      unit: clampStr(product.unit || 'Piece', 30),
      moq: Math.max(1, Number(product.moq || 1)),
      stock: Math.max(0, Number(product.stock || 0)),
      inStock: Boolean(product.inStock),
      featured: Boolean(product.featured),
      isNewArrival: Boolean(product.isNewArrival),
      isBestSeller: Boolean(product.isBestSeller),
      image: clampStr(product.image, 1000),
      galleryImages: (product.galleryImages || [product.image]).slice(0, 8),
      summary: clampStr(product.summary, 1200),
      highlights: (product.highlights || []).slice(0, 8),
      finishes: (product.finishes || []).slice(0, 8),
      specs: product.specs,
      rating: Math.min(5, Math.max(0, Number(product.rating || 4.7))),
      reviewCount: Math.max(0, Number(product.reviewCount || 0)),
      tag: clampStr(product.tag, 60),
      deleted: false,
      updatedAt: serverTimestamp(),
    };
    try {
      if (existing.exists()) {
        await updateDoc(ref, {
          ...basePayload,
          createdAt: existing.data().createdAt || serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...basePayload,
          createdAt: serverTimestamp(),
        });
      }
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === product.id);
        return exists
          ? prev.map((p) => (p.id === product.id ? product : p))
          : [product, ...prev];
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `products/${product.id}`);
    }
  };

  const deleteProductAdmin = async (productId: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    const ref = doc(db, 'products', productId);
    const existing = await getDoc(ref);
    try {
      if (existing.exists()) {
        await updateDoc(ref, {
          deleted: true,
          inStock: false,
          updatedAt: serverTimestamp(),
        });
      } else {
        const fallback = DEFAULT_PRODUCTS.find((p) => p.id === productId);
        if (fallback) {
          await setDoc(ref, {
            ...fallback,
            deleted: true,
            inStock: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
    }
  };

  const saveCategoryAdmin = async (cat: CategoryGroup) => {
    if (!isAdmin) throw new Error('Admin access required.');
    const ref = doc(db, 'categories', cat.id);
    const existing = await getDoc(ref);
    const payload = {
      id: clampStr(cat.id, 128),
      slug: clampStr(cat.slug, 128),
      name: clampStr(cat.name, 120),
      shortLabel: clampStr(cat.shortLabel, 60),
      parentGroup: clampStr(cat.parentGroup, 60),
      description: clampStr(cat.description, 500),
      bannerImage: clampStr(cat.bannerImage, 400),
      subItems: (cat.subItems || []).slice(0, 10),
      displayOrder: Number(cat.displayOrder || 1),
      active: Boolean(cat.active),
      updatedAt: serverTimestamp(),
    };
    try {
      if (existing.exists()) {
        await updateDoc(ref, {
          ...payload,
          createdAt: existing.data().createdAt || serverTimestamp(),
        });
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      setCategories((prev) => {
        const exists = prev.some((c) => c.id === cat.id);
        const next = exists ? prev.map((c) => (c.id === cat.id ? cat : c)) : [...prev, cat];
        return next.sort((a, b) => a.displayOrder - b.displayOrder);
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `categories/${cat.id}`);
    }
  };

  const deleteCategoryAdmin = async (categoryId: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      await deleteDoc(doc(db, 'categories', categoryId));
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
    }
  };

  const saveCouponAdmin = async (coupon: CouponCode) => {
    if (!isAdmin) throw new Error('Admin access required.');
    const ref = doc(db, 'coupons', coupon.id);
    const existing = await getDoc(ref);
    const payload = {
      id: clampStr(coupon.id, 64),
      code: clampStr(coupon.code.toUpperCase(), 32),
      description: clampStr(coupon.description, 200),
      discountType: coupon.discountType,
      discountValue: Math.max(1, Number(coupon.discountValue)),
      minOrderAmount: Math.max(0, Number(coupon.minOrderAmount)),
      maxDiscount: Math.max(0, Number(coupon.maxDiscount || 0)),
      active: Boolean(coupon.active),
      updatedAt: serverTimestamp(),
    };
    try {
      if (existing.exists()) {
        await updateDoc(ref, {
          ...payload,
          createdAt: existing.data().createdAt || serverTimestamp(),
        });
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      setCoupons((prev) => {
        const exists = prev.some((c) => c.id === coupon.id);
        return exists
          ? prev.map((c) => (c.id === coupon.id ? coupon : c))
          : [...prev, coupon];
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `coupons/${coupon.id}`);
    }
  };

  const deleteCouponAdmin = async (couponId: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      await deleteDoc(doc(db, 'coupons', couponId));
      setCoupons((prev) => prev.filter((c) => c.id !== couponId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `coupons/${couponId}`);
    }
  };

  const saveBannerAdmin = async (banner: StoreBanner) => {
    if (!isAdmin) throw new Error('Admin access required.');
    const ref = doc(db, 'banners', banner.id);
    const existing = await getDoc(ref);
    const payload = {
      id: clampStr(banner.id, 128),
      placement: banner.placement,
      kicker: clampStr(banner.kicker, 120),
      headline: clampStr(banner.headline, 180),
      subcopy: clampStr(banner.subcopy, 400),
      ctaLabel: clampStr(banner.ctaLabel, 60),
      categoryId: clampStr(banner.categoryId || 'all', 128),
      productId: clampStr(banner.productId || '', 128),
      image: clampStr(banner.image, 400),
      badgeText: clampStr(banner.badgeText, 60),
      displayOrder: Number(banner.displayOrder || 1),
      active: Boolean(banner.active),
      updatedAt: serverTimestamp(),
    };
    try {
      if (existing.exists()) {
        await updateDoc(ref, {
          ...payload,
          createdAt: existing.data().createdAt || serverTimestamp(),
        });
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      setBanners((prev) => {
        const exists = prev.some((b) => b.id === banner.id);
        return exists
          ? prev.map((b) => (b.id === banner.id ? banner : b))
          : [...prev, banner];
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `banners/${banner.id}`);
    }
  };

  const deleteBannerAdmin = async (bannerId: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      await deleteDoc(doc(db, 'banners', bannerId));
      setBanners((prev) => prev.filter((b) => b.id !== bannerId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `banners/${bannerId}`);
    }
  };

  const saveReviewAdmin = async (review: CustomerReview) => {
    if (!isAdmin || !user) throw new Error('Admin access required.');
    const ref = doc(db, 'reviews', review.id);
    const existing = await getDoc(ref);
    const payload = {
      id: clampStr(review.id, 128),
      userId: clampStr(review.userId || user.uid, 128),
      productId: clampStr(review.productId || 'general', 128),
      productName: clampStr(review.productName || 'Commercial Furniture', 180),
      author: clampStr(review.author, 100),
      location: clampStr(review.location || 'India', 100),
      rating: Math.min(5, Math.max(1, Math.round(review.rating || 5))),
      comment: clampStr(review.comment, 1000),
      verifiedBuyer: Boolean(review.verifiedBuyer),
      featured: Boolean(review.featured),
      date: clampStr(review.date || formatShortDate(), 40),
      updatedAt: serverTimestamp(),
    };
    try {
      if (existing.exists()) {
        await updateDoc(ref, {
          ...payload,
          createdAt: existing.data().createdAt || serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setReviews((prev) => {
        const exists = prev.some((r) => r.id === review.id);
        return exists ? prev.map((r) => (r.id === review.id ? review : r)) : [review, ...prev];
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `reviews/${review.id}`);
    }
  };

  const deleteReviewAdmin = async (reviewId: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      const ref = doc(db, 'reviews', reviewId);
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await deleteDoc(ref);
      }
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
    }
  };

  const saveSettingsAdmin = async (next: StoreSettings) => {
    if (!isAdmin) throw new Error('Admin access required.');
    const payload = {
      companyName: clampStr(next.companyName, 120),
      tagline: clampStr(next.tagline, 200),
      announcementEnabled: Boolean(next.announcementEnabled),
      announcementText: clampStr(next.announcementText, 240),
      phone: clampStr(next.phone, 30),
      whatsappNumber: clampStr(next.whatsappNumber, 30),
      email: clampStr(next.email, 160),
      addressLine1: clampStr(next.addressLine1, 160),
      addressLine2: clampStr(next.addressLine2, 160),
      cityPostal: clampStr(next.cityPostal, 120),
      gstin: clampStr(next.gstin, 30),
      gstRatePercent: Math.min(40, Math.max(0, Number(next.gstRatePercent))),
      freeShippingThreshold: Math.max(0, Number(next.freeShippingThreshold)),
      flatShippingFee: Math.max(0, Number(next.flatShippingFee)),
      codEnabled: Boolean(next.codEnabled),
      heroTitle: clampStr(next.heroTitle, 180),
      heroSubtitle: clampStr(next.heroSubtitle, 240),
      whyChooseIntro: clampStr(next.whyChooseIntro, 500),
      seoTitle: clampStr(next.seoTitle, 160),
      seoDescription: clampStr(next.seoDescription, 320),
      ogImage: clampStr(next.ogImage, 1000),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'settings', 'storefront'), payload);
      setSettings(next);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/storefront');
    }
  };

  const updateOrderAdmin = async (
    orderId: string,
    patch: {
      status: OrderStatus;
      paymentStatus: PaymentStatus;
      trackingNote?: string;
      trackingNumber?: string;
    }
  ) => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: patch.status,
        paymentStatus: patch.paymentStatus,
        trackingNote: clampStr(patch.trackingNote, 300),
        trackingNumber: clampStr(patch.trackingNumber, 80),
        updatedAt: serverTimestamp(),
      });
      setUserOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: patch.status,
                paymentStatus: patch.paymentStatus,
                trackingNote: patch.trackingNote,
                trackingNumber: patch.trackingNumber,
              }
            : o
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const updateEnquiryAdmin = async (
    enquiryId: string,
    status: SubmittedEnquiry['status'],
    notes?: string
  ) => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      const updatePayload: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
      };
      if (typeof notes === 'string') {
        updatePayload.notes = clampStr(notes, 1200);
      }
      await updateDoc(doc(db, 'enquiries', enquiryId), updatePayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enquiries/${enquiryId}`);
    }
  };

  const loadAdminDashboardData = async () => {
    if (!isAdmin) throw new Error('Admin access required.');
    try {
      const [ordSnap, usrSnap, enqSnap, subSnap, paySnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'newsletter'), limit(100))),
        getDocs(query(collection(db, 'payments'), limit(100))),
      ]);
      return {
        orders: ordSnap.docs.map((d) => ({ ...(d.data() as OrderRecord), id: d.id })),
        users: usrSnap.docs.map((d) => d.data() as UserProfile),
        enquiries: enqSnap.docs.map((d) => ({ ...(d.data() as SubmittedEnquiry), id: d.id })),
        subscribers: subSnap.docs.map((d) => d.data() as NewsletterRecord),
        payments: paySnap.docs.map((d) => d.data() as PaymentRecord),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_dashboard');
    }
  };

  const syncCatalogToCloudAdmin = async (): Promise<number> => {
    if (!isAdmin) throw new Error('Admin access required.');
    let count = 0;
    await saveSettingsAdmin(settings);
    count += 1;
    for (const c of DEFAULT_COUPONS) {
      await saveCouponAdmin(c);
      count += 1;
    }
    for (const b of DEFAULT_BANNERS) {
      await saveBannerAdmin(b);
      count += 1;
    }
    for (const p of DEFAULT_PRODUCTS.slice(0, 10)) {
      await saveProductAdmin(p);
      count += 1;
    }
    return count;
  };

  const value = useMemo<StoreContextValue>(
    () => ({
      authReady,
      user,
      userProfile,
      isAdmin,
      authBusy,
      signInWithGoogle,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      changeUserPassword,
      resendVerificationEmail,
      refreshAuthVerification,
      signOutUser,
      products,
      categories,
      banners,
      coupons,
      reviews,
      settings,
      storeLoading,
      cartItems,
      wishlistIds,
      recentlyViewedIds,
      recordViewedProduct,
      addToCart,
      loadPresetToCart,
      updateCartQty,
      removeCartItem,
      clearCart,
      toggleWishlist,
      userOrders,
      userEnquiries,
      refreshUserRecords,
      updateUserProfile,
      placeOrder,
      requestOrderCancel,
      submitEnquiry,
      submitReview,
      subscribeNewsletter,
      saveProductAdmin,
      deleteProductAdmin,
      saveCategoryAdmin,
      deleteCategoryAdmin,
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
    }),
    [
      authReady,
      user,
      userProfile,
      isAdmin,
      authBusy,
      products,
      categories,
      banners,
      coupons,
      reviews,
      settings,
      storeLoading,
      cartItems,
      wishlistIds,
      recentlyViewedIds,
      userOrders,
      userEnquiries,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
