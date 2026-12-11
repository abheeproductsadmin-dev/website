import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Category, Product, ProductVariant, SiteSettings } from '../types/store';

interface ToastState {
  id: number;
  message: string;
  undoItem?: CartItem;
}

interface StoreContextValue {
  settings: SiteSettings | null;
  categories: Category[];
  products: Product[];
  loading: boolean;
  error: string | null;
  refreshStore: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  addToCart: (product: Product, variant: ProductVariant, quantity?: number) => void;
  updateCartQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  toast: ToastState | null;
  dismissToast: () => void;
  undoRemove: () => void;
}

const CART_STORAGE_KEY = 'abhee_products_cart_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => loadStoredCart());
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const refreshStore = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Unable to load ABHEE PRODUCTS catalogue.');
      const data = (await res.json()) as {
        settings: SiteSettings;
        categories: Category[];
        products: Product[];
      };
      setSettings(data.settings);
      setCategories(data.categories);
      setProducts(data.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load store data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  // Keep a cart restored from localStorage in sync with the live catalogue: refresh prices and
  // stock limits, and drop variants that were deleted or disabled since the cart was saved.
  useEffect(() => {
    if (products.length === 0) return;
    const variantIndex = new Map<string, { product: Product; variant: ProductVariant }>();
    for (const product of products) {
      for (const variant of product.variants) variantIndex.set(variant.id, { product, variant });
    }
    setCart((prev) => {
      let changed = false;
      const next: CartItem[] = [];
      for (const item of prev) {
        const match = variantIndex.get(item.variantId);
        if (!match || !match.product.isAvailable || !match.variant.isAvailable || match.variant.stockQuantity <= 0) {
          changed = true;
          continue;
        }
        const quantity = Math.min(item.quantity, match.variant.stockQuantity);
        if (
          quantity !== item.quantity ||
          item.unitPriceLkr !== match.variant.priceLkr ||
          item.maxStock !== match.variant.stockQuantity
        ) {
          changed = true;
          next.push({ ...item, quantity, unitPriceLkr: match.variant.priceLkr, maxStock: match.variant.stockQuantity });
        } else {
          next.push(item);
        }
      }
      return changed ? next : prev;
    });
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message: string, undoItem?: CartItem) => {
    setToast({ id: Date.now(), message, undoItem });
  }, []);

  const addToCart = useCallback(
    (product: Product, variant: ProductVariant, quantity = 1) => {
      if (!product.isAvailable || !variant.isAvailable || variant.stockQuantity <= 0) {
        showToast(`${product.name} (${variant.label}) is currently out of stock`);
        return;
      }
      const safeQty = Math.max(1, Math.min(variant.stockQuantity, quantity));
      const primaryImg = product.images.find((i) => i.isPrimary)?.imageUrl || product.images[0]?.imageUrl || '';

      setCart((prev) => {
        const existing = prev.find((item) => item.variantId === variant.id);
        if (existing) {
          const nextQty = Math.min(variant.stockQuantity, existing.quantity + safeQty);
          return prev.map((item) =>
            item.variantId === variant.id
              ? { ...item, quantity: nextQty, unitPriceLkr: variant.priceLkr }
              : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            productSlug: product.slug,
            productName: product.name,
            variantId: variant.id,
            variantLabel: variant.label,
            unitPriceLkr: variant.priceLkr,
            quantity: safeQty,
            maxStock: variant.stockQuantity,
            imageUrl: primaryImg,
          },
        ];
      });
      showToast(`Added ${product.name} (${variant.label}) to your bag`);
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => {
        const removed = prev.find((i) => i.variantId === variantId);
        if (removed) {
          setToast({
            id: Date.now(),
            message: `Removed ${removed.productName} (${removed.variantLabel})`,
            undoItem: removed,
          });
        }
        return prev.filter((i) => i.variantId !== variantId);
      });
      return;
    }
    setCart((prev) =>
      prev
        .filter((item) => item.variantId !== variantId || item.maxStock > 0)
        .map((item) =>
          item.variantId === variantId
            ? { ...item, quantity: Math.min(item.maxStock, Math.max(1, quantity)) }
            : item
        )
    );
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => {
      const removed = prev.find((i) => i.variantId === variantId);
      if (removed) {
        setToast({
          id: Date.now(),
          message: `Removed ${removed.productName} (${removed.variantLabel})`,
          undoItem: removed,
        });
      }
      return prev.filter((i) => i.variantId !== variantId);
    });
  }, []);

  const undoRemove = useCallback(() => {
    if (!toast?.undoItem) return;
    const itemToRestore = toast.undoItem;
    setCart((prev) => {
      if (prev.some((i) => i.variantId === itemToRestore.variantId)) return prev;
      return [itemToRestore, ...prev];
    });
    setToast(null);
  }, [toast]);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPriceLkr * item.quantity, 0),
    [cart]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      settings,
      categories,
      products,
      loading,
      error,
      refreshStore,
      cart,
      cartCount,
      cartSubtotal,
      cartOpen,
      setCartOpen,
      searchOpen,
      setSearchOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      toast,
      dismissToast: () => setToast(null),
      undoRemove,
    }),
    [
      settings,
      categories,
      products,
      loading,
      error,
      refreshStore,
      cart,
      cartCount,
      cartSubtotal,
      cartOpen,
      searchOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      toast,
      undoRemove,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
