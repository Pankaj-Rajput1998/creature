import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatINR, getVolumeDiscountRate } from '../data/catalog';
import { useStore } from '../context/StoreContext';

interface QuoteCartDrawerProps {
  open: boolean;
  onClose: () => void;
  onProceedCheckout: () => void;
  onGoBulkQuote: () => void;
}

export function QuoteCartDrawer({
  open,
  onClose,
  onProceedCheckout,
  onGoBulkQuote,
}: QuoteCartDrawerProps) {
  const { cartItems, settings, updateCartQty, removeCartItem, clearCart } = useStore();

  if (!open) return null;

  const totalUnits = cartItems.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cartItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const volumeRate = getVolumeDiscountRate(totalUnits);
  const discountAmount = Math.round(subtotal * volumeRate);
  const taxable = subtotal - discountAmount;
  const shippingFee =
    taxable === 0 || taxable >= settings.freeShippingThreshold ? 0 : settings.flatShippingFee;
  const gstAmount = Math.round(taxable * (settings.gstRatePercent / 100));
  const grandTotal = taxable + shippingFee + gstAmount;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#071D49]/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#0052CC]" />
            <h2 className="font-display text-base font-bold text-[#071D49]">
              Shopping Cart ({totalUnits})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#071D49]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cartItems.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-display text-sm font-semibold text-[#071D49]">
                Your furniture cart is empty
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add office chairs, steel almirahs, lockers, or tables to calculate GST &amp; bulk
                tiers.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {cartItems.map((item) => (
                <li
                  key={`${item.product.id}-${item.selectedFinish}`}
                  className="flex gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    referrerPolicy="no-referrer"
                    className="h-16 w-20 shrink-0 rounded-lg object-cover bg-slate-100"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-display text-xs font-bold text-[#071D49]">
                        {item.product.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.product.id, item.selectedFinish)}
                        aria-label="Remove item"
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Finish: {item.selectedFinish}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-md border border-slate-200">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.id, item.selectedFinish, -1)}
                          className="p-1 text-slate-600 hover:text-[#0052CC]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2.5 font-mono text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.id, item.selectedFinish, 1)}
                          className="p-1 text-slate-600 hover:text-[#0052CC]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-[#071D49]">
                        {formatINR(item.product.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="border-t border-slate-200 bg-[#F3F7FC] p-5">
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-[#071D49]">
                  {formatINR(subtotal)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Volume Discount ({Math.round(volumeRate * 100)}%)</span>
                  <span className="font-mono font-semibold">-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="font-mono font-semibold text-[#071D49]">
                  {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>GST ({settings.gstRatePercent}%)</span>
                <span className="font-mono font-semibold text-[#071D49]">
                  {formatINR(gstAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-[#071D49]">
                <span>Estimated Total</span>
                <span className="font-mono text-[#0052CC]">{formatINR(grandTotal)}</span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onProceedCheckout();
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0052CC] text-xs sm:text-sm font-semibold text-white hover:bg-[#003D99]"
              >
                <span>Proceed to 4-Step Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoBulkQuote();
                  }}
                  className="text-xs font-semibold text-[#0052CC] hover:underline"
                >
                  Request Custom B2B Quote
                </button>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-slate-500 hover:text-rose-600"
                >
                  Clear Cart
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
