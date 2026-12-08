import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Filter,
  Heart,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types/domain';
import { SafeMedia } from './MaterialArtwork';
import { ProductCard } from './ProductCard';

export function ProductsPage() {
  const { storefront, currentPath, navigate } = useStore();
  const params = useMemo(() => new URLSearchParams(currentPath.split('?')[1] || ''), [currentPath]);

  const [selectedCategory, setSelectedCategory] = useState(params.get('category') || 'all');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [search, setSearch] = useState(params.get('search') || '');
  const [maxPrice, setMaxPrice] = useState<number>(30000);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState('bestselling');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    setSelectedCategory(params.get('category') || 'all');
    setSearch(params.get('search') || '');
    setPage(1);
  }, [params]);

  const categories = storefront?.categories ?? [];
  const allProducts = storefront?.products ?? [];

  const brands = useMemo(() => {
    const set = new Set<string>();
    for (const p of allProducts) {
      if (p.brand) set.add(p.brand);
    }
    return Array.from(set).sort();
  }, [allProducts]);

  const filtered = useMemo(() => {
    let list = [...allProducts];
    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.categoryId === selectedCategory);
    }
    if (selectedBrand !== 'all') {
      list = list.filter((p) => p.brand === selectedBrand);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      );
    }
    list = list.filter((p) => p.price <= maxPrice);
    if (onlyInStock) list = list.filter((p) => p.stock > 0);

    if (sortBy === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (sortBy === 'newest') list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else list.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller) || b.reviewCount - a.reviewCount);

    return list;
  }, [allProducts, selectedCategory, selectedBrand, search, maxPrice, onlyInStock, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const pageItems = filtered.slice((page - 1) * perPage, page * perPage);

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-8">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="text-xs text-[#687386] flex items-center gap-1.5">
            <button type="button" onClick={() => navigate('/')} className="hover:text-[#073B78]">
              Home
            </button>
            <span>/</span>
            <span className="text-[#073B78] font-semibold">Construction Materials</span>
          </div>
          <h1 className="mt-1 font-display font-bold text-2xl lg:text-3xl text-[#073B78]">
            {selectedCategory === 'all'
              ? 'All Construction Materials'
              : categories.find((c) => c.id === selectedCategory)?.name || 'Materials Catalog'}
          </h1>
          <p className="text-sm text-[#687386] tabular-nums">
            Showing {filtered.length} verified building supply items
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#687386] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by name, brand, SKU..."
              className="h-10 pl-9 pr-3 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-[#073B78]"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-[#073B78]"
          >
            <option value="bestselling">Sort: Best Selling</option>
            <option value="newest">Sort: Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[#073B78]">
                <Filter className="w-4 h-4" />
                <span>Filters</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedBrand('all');
                  setSearch('');
                  setMaxPrice(30000);
                  setOnlyInStock(false);
                }}
                className="text-xs font-semibold text-[#0B4A91] hover:underline"
              >
                Reset
              </button>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#687386] mb-2">
                Categories
              </div>
              <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setPage(1);
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-[#073B78] text-white font-semibold'
                      : 'text-[#1B2430] hover:bg-[#F3F6FC]'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setPage(1);
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      selectedCategory === cat.id
                        ? 'bg-[#073B78] text-white font-semibold'
                        : 'text-[#1B2430] hover:bg-[#F3F6FC]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#687386] mb-2">
                Brand
              </div>
              <select
                value={selectedBrand}
                onChange={(e) => {
                  setSelectedBrand(e.target.value);
                  setPage(1);
                }}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="all">All Certified Brands</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#687386] mb-2">
                <span>Max Price</span>
                <span className="text-[#073B78] tabular-nums">₹{maxPrice.toLocaleString('en-IN')}</span>
              </div>
              <input
                type="range"
                min={100}
                max={30000}
                step={100}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(Number(e.target.value));
                  setPage(1);
                }}
                className="w-full accent-[#073B78]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#1B2430] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => {
                  setOnlyInStock(e.target.checked);
                  setPage(1);
                }}
                className="rounded accent-[#073B78]"
              />
              <span>In-stock items only</span>
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {pageItems.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <p className="font-display font-bold text-lg text-[#073B78]">
                No matching materials found
              </p>
              <p className="mt-1 text-sm text-[#687386]">
                Try broadening your price filter or clearing the search term.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {pageItems.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPage(idx + 1)}
                  className={`w-9 h-9 rounded-lg text-sm font-semibold tabular-nums transition-colors ${
                    page === idx + 1
                      ? 'bg-[#073B78] text-white'
                      : 'bg-white border border-slate-200 text-[#1B2430] hover:border-[#073B78]'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductDetailPage({ slugOrId }: { slugOrId: string }) {
  const {
    storefront,
    navigate,
    addToCart,
    setCartDrawerOpen,
    user,
    toggleWishlist,
    markProductViewed,
    recentlyViewed,
  } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setLoading(true);
    setActiveImageIdx(0);
    setQty(1);
    fetch(`/api/products/${encodeURIComponent(slugOrId)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Not found'))))
      .then((data) => {
        setProduct(data.product);
        setRelated(data.related || []);
        if (data.product?.id) markProductViewed(data.product.id);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slugOrId, markProductViewed]);

  const recentProducts = useMemo(() => {
    const all = storefront?.products ?? [];
    return recentlyViewed
      .filter((id) => id !== product?.id)
      .map((id) => all.find((p) => p.id === id))
      .filter(Boolean)
      .slice(0, 4) as Product[];
  }, [recentlyViewed, storefront?.products, product?.id]);

  if (loading) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-10">
        <div className="h-96 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-16 text-center">
        <h1 className="font-display font-bold text-2xl text-[#073B78]">Product Not Found</h1>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="mt-4 px-5 py-2.5 rounded-lg bg-[#073B78] text-white text-sm font-semibold"
        >
          Browse All Materials
        </button>
      </div>
    );
  }

  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;
  const isWishlisted = Boolean(user?.wishlist.includes(product.id));
  const categoryName =
    storefront?.categories.find((c) => c.id === product.categoryId)?.name || 'Construction';

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-6 py-8">
      <div className="text-xs text-[#687386] flex items-center gap-1.5 mb-5">
        <button type="button" onClick={() => navigate('/')} className="hover:text-[#073B78]">
          Home
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => navigate(`/products?category=${encodeURIComponent(product.categoryId)}`)}
          className="hover:text-[#073B78]"
        >
          {categoryName}
        </button>
        <span>/</span>
        <span className="text-[#073B78] font-semibold truncate">{product.name}</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Image Gallery with Zoom */}
        <div className="lg:col-span-6 space-y-3">
          <div
            onClick={() => setZoomed(!zoomed)}
            className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#F3F6FC] border border-slate-200 cursor-zoom-in"
          >
            <SafeMedia
              src={product.images[activeImageIdx]}
              alt={product.name}
              fallbackKey={product.categoryId}
              className={`w-full h-full object-cover transition-transform duration-300 ${
                zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
              }`}
            />
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-white/90 text-[#1B2430] text-xs font-medium inline-flex items-center gap-1 shadow-xs">
              <ZoomIn className="w-3.5 h-3.5" />
              <span>{zoomed ? 'Click to reset' : 'Click to zoom'}</span>
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                    idx === activeImageIdx ? 'border-[#073B78]' : 'border-slate-200'
                  }`}
                >
                  <SafeMedia src={img} alt={`${product.name} ${idx + 1}`} fallbackKey={product.categoryId} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-[#687386] flex items-center gap-2">
              <span className="text-[#0B4A91] font-bold uppercase tracking-wider">
                {product.brand || 'Prabha Certified'}
              </span>
              <span>·</span>
              <span className="font-mono">SKU: {product.sku}</span>
            </div>

            <h1 className="mt-1.5 font-display font-bold text-2xl lg:text-3xl text-[#073B78]">
              {product.name}
            </h1>

            <div className="mt-2 flex items-center gap-3 text-sm">
              <div className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="w-4 h-4 fill-current" />
                ))}
              </div>
              <span className="font-semibold tabular-nums">{product.rating.toFixed(1)}</span>
              <span className="text-[#687386] tabular-nums">({product.reviewCount} verified reviews)</span>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-[#F3F6FC] border border-slate-200/80 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-[#1B2430] tabular-nums">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
              <span className="text-sm font-semibold text-[#687386]">per {product.unit}</span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="text-base text-[#687386] line-through tabular-nums">
                    ₹{product.originalPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-bold text-[#389E2D]">Save {discountPct}%</span>
                </>
              )}
            </div>

            <p className="mt-4 text-sm text-[#1B2430] leading-relaxed">{product.description}</p>

            {/* Availability & Delivery */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg border border-slate-200 flex items-center gap-2.5">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${product.stock > 0 ? 'text-emerald-600' : 'text-red-500'}`}
                />
                <div>
                  <div className="font-semibold text-[#1B2430]">
                    {product.stock > 0 ? `In Stock (${product.stock} ${product.unit}s)` : 'Out of Stock'}
                  </div>
                  <div className="text-[#687386]">Ready for site dispatch</div>
                </div>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-[#0B4A91] shrink-0" />
                <div>
                  <div className="font-semibold text-[#1B2430]">Same/Next-Day Site Delivery</div>
                  <div className="text-[#687386]">
                    Free above ₹{(storefront?.settings.freeDeliveryThreshold || 10000).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            </div>

            {/* Quantity & Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center border border-slate-300 rounded-lg bg-white h-11">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-full flex items-center justify-center hover:bg-slate-100"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, product.stock)}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Math.min(product.stock || 1, Number(e.target.value) || 1)))}
                  className="w-16 text-center text-sm font-bold tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                  className="w-10 h-full flex items-center justify-center hover:bg-slate-100"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  addToCart(product, qty);
                  setCartDrawerOpen(true);
                }}
                className="flex-1 min-w-[160px] h-11 px-5 rounded-lg bg-[#0B4A91] hover:bg-[#073B78] disabled:bg-slate-300 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart · ₹{(product.price * qty).toLocaleString('en-IN')}</span>
              </button>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  addToCart(product, qty);
                  navigate('/checkout');
                }}
                className="h-11 px-5 rounded-lg bg-[#13C9E8] hover:bg-[#0fb8d6] disabled:bg-slate-200 text-[#073B78] text-sm font-bold transition-colors"
              >
                Buy Now
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className={`w-11 h-11 rounded-lg border flex items-center justify-center transition-colors ${
                  isWishlisted
                    ? 'border-red-500 bg-red-50 text-red-600'
                    : 'border-slate-300 text-[#687386] hover:border-[#073B78] hover:text-[#073B78]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          {/* Technical Specifications */}
          {product.specs.length > 0 && (
            <div className="mt-6 pt-6 border-t border-slate-200">
              <div className="flex items-center gap-2 text-sm font-display font-bold text-[#073B78] mb-3">
                <ShieldCheck className="w-4 h-4" />
                <span>Technical Specifications</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {product.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="p-2.5 rounded-lg bg-[#F3F6FC] flex items-center justify-between gap-2"
                  >
                    <span className="text-[#687386]">{spec.label}</span>
                    <span className="font-semibold text-[#1B2430] text-right">{spec.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display font-bold text-xl text-[#073B78] mb-4">
            Related Construction Materials
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display font-bold text-xl text-[#073B78] mb-4">Recently Viewed</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
