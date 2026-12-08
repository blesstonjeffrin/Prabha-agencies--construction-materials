import React from 'react';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types/domain';
import { SafeMedia } from './MaterialArtwork';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, navigate, user, toggleWishlist } = useStore();
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;
  const isWishlisted = Boolean(user?.wishlist.includes(product.id));
  const outOfStock = product.stock <= 0;

  return (
    <article className="group bg-white rounded-xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all duration-200 p-3 flex flex-col">
      {/* Product Image Box */}
      <div
        onClick={() => navigate(`/products/${encodeURIComponent(product.slug)}`)}
        className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#F5F7FB] cursor-pointer mb-3"
      >
        <SafeMedia
          src={product.images[0]}
          alt={product.name}
          fallbackKey={product.categoryId}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />

        {discountPct > 0 && (
          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#389E2D] text-white text-[11px] font-bold tabular-nums shadow-xs">
            -{discountPct}%
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className={`absolute top-2 left-2 w-7 h-7 rounded-full flex items-center justify-center transition-all shadow-xs ${
            isWishlisted
              ? 'bg-red-500 text-white opacity-100'
              : 'bg-white/90 text-slate-600 opacity-0 group-hover:opacity-100 hover:text-red-500'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Product Info */}
      <div className="flex-1 flex flex-col">
        <div className="text-[11px] font-medium text-[#687386] mb-0.5 truncate">
          {product.brand || 'Prabha Certified'}
        </div>
        <h3
          onClick={() => navigate(`/products/${encodeURIComponent(product.slug)}`)}
          className="text-[14px] font-bold text-[#1B2430] leading-snug line-clamp-1 cursor-pointer hover:text-[#073B78] transition-colors"
        >
          {product.name}
        </h3>

        <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
          <span className="text-[15px] font-bold text-[#1B2430] tabular-nums">
            ₹{product.price.toLocaleString('en-IN')}
            <span className="text-[12px] font-medium text-[#687386]"> / {product.unit}</span>
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-xs text-[#687386] line-through tabular-nums">
              ₹{product.originalPrice.toLocaleString('en-IN')}
            </span>
          )}
        </div>

        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#687386]">
          <div className="flex items-center gap-0.5 text-amber-400">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} className="w-3 h-3 fill-current" />
            ))}
          </div>
          <span className="font-semibold text-[#1B2430] tabular-nums">{product.rating.toFixed(1)}</span>
          <span className="tabular-nums">
            ({product.reviewCount >= 1000 ? `${(product.reviewCount / 1000).toFixed(1)}k` : product.reviewCount})
          </span>
          <span className="ml-auto text-[11px] font-medium">
            {outOfStock ? (
              <span className="text-red-600">Out of stock</span>
            ) : (
              <span className="text-emerald-700">In stock</span>
            )}
          </span>
        </div>

        {/* Two Action Buttons matching screenshot */}
        <div className="mt-3 pt-1 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
            className="h-9 px-2 rounded-md bg-[#0B4A91] hover:bg-[#073B78] disabled:bg-slate-300 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
            <span>Add to Cart</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(`/products/${encodeURIComponent(product.slug)}`)}
            className="h-9 px-2 rounded-md border border-slate-300 hover:border-[#073B78] hover:text-[#073B78] text-[#1B2430] text-xs font-semibold flex items-center justify-center transition-colors whitespace-nowrap"
          >
            View Details
          </button>
        </div>
      </div>
    </article>
  );
}
