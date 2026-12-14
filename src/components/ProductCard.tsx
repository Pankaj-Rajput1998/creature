import { useState } from 'react';
import { Check, Eye, FileText, Heart, Plus, Scale, Star } from 'lucide-react';
import { formatINR, getDiscountPercent } from '../data/catalog';
import { Product } from '../types';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  qtyInCart: number;
  isCompared: boolean;
  isSaved: boolean;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product, qty?: number, finish?: string) => void;
  onToggleCompare: (productId: string) => void;
  onToggleWishlist: (productId: string) => void;
}

export function ProductCard({
  product,
  qtyInCart,
  isCompared,
  isSaved,
  onOpenProduct,
  onAddToCart,
  onToggleCompare,
  onToggleWishlist,
}: ProductCardProps) {
  const [selectedFinish, setSelectedFinish] = useState(
    product.finishes[0]?.name || 'Standard Finish'
  );
  const discountPct = getDiscountPercent(product.price, product.originalPrice);

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#F28C28]/60 hover:shadow-lg">
      <div>
        {/* Image Frame */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3F7FC]">
          <button
            type="button"
            onClick={() => onOpenProduct(product)}
            className="block h-full w-full text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0052CC]"
          >
            <ProductVisual
              src={product.image}
              alt={product.name}
              title={product.name}
              fit={product.image.startsWith('/images/') ? 'contain' : 'cover'}
            />
          </button>

          {/* Subtle Category / Offer Tag */}
          {product.priceOnRequest ? (
            <span className="absolute left-2.5 top-2.5 rounded-md bg-[#071D49] px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase shadow-xs">
              Custom Build
            </span>
          ) : discountPct > 0 ? (
            <span className="absolute left-2.5 top-2.5 rounded-md bg-[#F28C28] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase shadow-xs">
              Save {discountPct}%
            </span>
          ) : null}

          {/* Wishlist Toggle */}
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
            className="absolute right-2.5 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-[#17253D] shadow-xs transition-colors hover:text-rose-600"
          >
            <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-rose-600 text-rose-600' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onOpenProduct(product)}
            className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-[#071D49]/90 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 backdrop-blur-sm transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100"
          >
            <Eye className="h-3 w-3 text-[#F28C28]" />
            <span>Quick View</span>
          </button>
        </div>

        {/* Details Body */}
        <div className="p-3.5 pb-2.5">
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-[#5B6B82]">
            <span className="truncate font-semibold tracking-wider text-[#0052CC] uppercase">
              {product.categoryLabel}
            </span>
            <span className="inline-flex shrink-0 items-center gap-0.5 font-mono font-semibold text-[#071D49]">
              <Star className="h-3 w-3 fill-[#F28C28] text-[#F28C28]" />
              <span>{product.rating.toFixed(1)}</span>
            </span>
          </div>

          <h3 className="mt-1 font-display text-sm font-bold leading-snug text-[#071D49]">
            <button
              type="button"
              onClick={() => onOpenProduct(product)}
              className="line-clamp-2 text-left transition-colors hover:text-[#F28C28]"
            >
              {product.name}
            </button>
          </h3>

          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#5B6B82]">
            {product.summary}
          </p>

          {/* Finish swatches & MOQ */}
          <div className="mt-2.5 flex items-center justify-between gap-1.5">
            <div className="flex min-w-0 items-center gap-1">
              {product.finishes.slice(0, 4).map((fin) => {
                const selected = fin.name === selectedFinish;
                return (
                  <button
                    key={fin.name}
                    type="button"
                    title={fin.name}
                    aria-label={`Select finish ${fin.name}`}
                    onClick={() => setSelectedFinish(fin.name)}
                    className={`h-3.5 w-3.5 shrink-0 rounded-full border transition-transform ${
                      selected
                        ? 'scale-110 border-white ring-2 ring-[#F28C28] ring-offset-1'
                        : 'border-slate-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: fin.swatch }}
                  />
                );
              })}
              <span className="ml-1 truncate text-[10px] text-[#5B6B82]">
                {selectedFinish}
              </span>
            </div>

            <span className="shrink-0 font-mono text-[10px] font-medium text-[#5B6B82]">
              MOQ {product.moq}
            </span>
          </div>
        </div>
      </div>

      {/* Price & CTA Footer */}
      <div className="border-t border-slate-100 bg-[#F3F7FC]/65 px-3.5 py-3">
        <div className="flex items-end justify-between gap-1.5">
          <div className="min-w-0">
            {product.priceOnRequest ? (
              <>
                <span className="font-display text-sm font-extrabold text-[#071D49]">
                  Get Quote
                </span>
                <span className="block truncate text-[10px] text-[#5B6B82]">
                  Custom size pricing
                </span>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-mono text-base font-bold tabular-nums text-[#071D49]">
                    {formatINR(product.price)}
                  </span>
                  {discountPct > 0 && (
                    <span className="font-mono text-[11px] tabular-nums text-slate-400 line-through">
                      {formatINR(product.originalPrice)}
                    </span>
                  )}
                </div>
                <span className="block truncate text-[10px] text-[#5B6B82]">
                  per {product.unit} + GST
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleCompare(product.id)}
            aria-pressed={isCompared}
            title={isCompared ? 'Remove from comparison' : 'Compare specs'}
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              isCompared
                ? 'border-[#071D49] bg-[#071D49] text-white'
                : 'border-slate-200 bg-white text-[#5B6B82] hover:border-[#0052CC] hover:text-[#0052CC]'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onOpenProduct(product)}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-300 bg-white px-2 text-[11px] font-semibold text-[#071D49] whitespace-nowrap transition-colors hover:border-[#071D49] hover:bg-[#071D49] hover:text-white"
          >
            Details
          </button>

          {product.priceOnRequest ? (
            <button
              type="button"
              onClick={() => onOpenProduct(product)}
              className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-[#0052CC] px-2 text-[11px] font-bold text-white whitespace-nowrap transition-colors hover:bg-[#003D99]"
            >
              <FileText className="h-3 w-3 shrink-0" />
              <span>Quote</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onAddToCart(product, product.moq, selectedFinish)}
              disabled={!product.inStock}
              className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-bold whitespace-nowrap transition-colors disabled:opacity-50 ${
                qtyInCart > 0
                  ? 'bg-[#071D49] text-white hover:bg-[#0052CC]'
                  : 'bg-[#F28C28] text-white hover:bg-[#D97716]'
              }`}
            >
              {qtyInCart > 0 ? (
                <>
                  <Check className="h-3 w-3 shrink-0" />
                  <span>In Cart ({qtyInCart})</span>
                </>
              ) : (
                <>
                  <Plus className="h-3 w-3 shrink-0" />
                  <span>Add Cart</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
