import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  CartItem,
  Category,
  Coupon,
  HeroBanner,
  Product,
  ProjectItem,
  ServiceItem,
  Testimonial,
  UserProfile,
  WebsiteSettings,
} from '../types/domain';

interface StorefrontData {
  settings: WebsiteSettings;
  categories: Category[];
  products: Product[];
  services: ServiceItem[];
  banners: HeroBanner[];
  projects: ProjectItem[];
  testimonials: Testimonial[];
  coupons: Coupon[];
}

interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  storefront: StorefrontData | null;
  loadingStorefront: boolean;
  refreshStorefront: () => Promise<void>;
  currentPath: string;
  navigate: (to: string) => void;
  user: UserProfile | null;
  token: string | null;
  setSession: (token: string | null, user: UserProfile | null) => void;
  logout: () => void;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, quantity?: number) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  recentlyViewed: string[];
  markProductViewed: (productId: string) => void;
  toggleWishlist: (productId: string) => Promise<void>;
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const GUEST_CART_KEY = 'prabha_guest_cart_v1';
const RECENT_VIEWED_KEY = 'prabha_recent_products_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [storefront, setStorefront] = useState<StorefrontData | null>(null);
  const [loadingStorefront, setLoadingStorefront] = useState(true);
  const [currentPath, setCurrentPath] = useState<string>(
    () => window.location.pathname + window.location.search,
  );
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_VIEWED_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setCurrentPath(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setCurrentPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const apiFetch = useCallback(
    async <T = unknown,>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers);
      if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token],
  );

  const refreshStorefront = useCallback(async () => {
    try {
      const data = await fetch('/api/storefront').then((r) => r.json());
      setStorefront(data);
      // Hydrate guest cart with live product prices & availability
      setCart((prev) =>
        prev
          .map((item) => {
            const liveProd = (data.products as Product[]).find((p) => p.id === item.productId);
            return liveProd ? { ...item, product: liveProd } : null;
          })
          .filter(Boolean) as CartItem[],
      );
    } catch (err) {
      console.error('Failed to load storefront:', err);
    } finally {
      setLoadingStorefront(false);
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  // Persist guest cart & sync authenticated cart
  useEffect(() => {
    const minimal = cart.map((c) => ({ productId: c.productId, quantity: c.quantity }));
    if (token && user) {
      fetch('/api/cart', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items: minimal }),
      }).catch(() => {});
    } else {
      try {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(minimal));
      } catch {
        // ignore storage quota
      }
    }
  }, [cart, token, user]);

  const setSession = useCallback(
    (newToken: string | null, newUser: UserProfile | null) => {
      setToken(newToken);
      setUser(newUser);
      if (newToken && newUser) {
        fetch('/api/cart', {
          headers: { Authorization: `Bearer ${newToken}` },
        })
          .then((r) => r.json())
          .then((data) => {
            if (Array.isArray(data.items) && data.items.length > 0) {
              setCart((guestCart) => {
                const mergedMap = new Map<string, CartItem>();
                for (const item of data.items as CartItem[]) {
                  mergedMap.set(item.productId, item);
                }
                for (const g of guestCart) {
                  const existing = mergedMap.get(g.productId);
                  if (existing) {
                    mergedMap.set(g.productId, {
                      ...existing,
                      quantity: Math.max(existing.quantity, g.quantity),
                    });
                  } else {
                    mergedMap.set(g.productId, g);
                  }
                }
                return Array.from(mergedMap.values());
              });
            }
          })
          .catch(() => {});
      }
    },
    [],
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    showToast('Signed out successfully', 'info');
  }, [showToast]);

  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (product.stock <= 0) {
        showToast(`${product.name} is currently out of stock`, 'error');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((c) => c.productId === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((c) =>
            c.productId === product.id ? { ...c, quantity: nextQty, product } : c,
          );
        }
        return [...prev, { productId: product.id, quantity: Math.min(product.stock, quantity), product }];
      });
      showToast(`Added ${product.name} to cart`);
    },
    [showToast],
  );

  const updateCartQty = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((c) => c.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((c) => {
        if (c.productId !== productId) return c;
        const maxStock = c.product?.stock ?? 99999;
        return { ...c, quantity: Math.min(maxStock, Math.max(1, quantity)) };
      }),
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    try {
      localStorage.removeItem(GUEST_CART_KEY);
    } catch {
      // ignore
    }
  }, []);

  const markProductViewed = useCallback((productId: string) => {
    setRecentlyViewed((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user || !token) {
        showToast('Please sign in to save products to your wishlist', 'info');
        navigate('/account');
        return;
      }
      const exists = user.wishlist.includes(productId);
      const nextWishlist = exists
        ? user.wishlist.filter((id) => id !== productId)
        : [...user.wishlist, productId];
      try {
        const res = await apiFetch<{ user: UserProfile }>('/api/account/profile', {
          method: 'PUT',
          body: JSON.stringify({ wishlist: nextWishlist }),
        });
        setUser(res.user);
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update wishlist', 'error');
      }
    },
    [user, token, apiFetch, navigate, showToast],
  );

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => {
    const unitPrice = item.product?.price ?? 0;
    return acc + unitPrice * item.quantity;
  }, 0);

  return (
    <StoreContext.Provider
      value={{
        storefront,
        loadingStorefront,
        refreshStorefront,
        currentPath,
        navigate,
        user,
        token,
        setSession,
        logout,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartDrawerOpen,
        setCartDrawerOpen,
        recentlyViewed,
        markProductViewed,
        toggleWishlist,
        apiFetch,
        showToast,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2.5 border transition-all ${
              t.type === 'error'
                ? 'bg-red-600 text-white border-red-700'
                : t.type === 'info'
                  ? 'bg-[#073B78] text-white border-[#0B4A91]'
                  : 'bg-white text-[#1B2430] border-slate-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                t.type === 'error'
                  ? 'bg-red-200'
                  : t.type === 'info'
                    ? 'bg-[#13C9E8]'
                    : 'bg-emerald-500'
              }`}
            />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
