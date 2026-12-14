import { useMemo, useState } from 'react';
import { ArrowRight, Check, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  ESTIMATOR_PRESETS,
  formatINR,
  getVolumeDiscountRate,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';

interface EstimatorSectionProps {
  onLoadPresetToCart: (entries: { product: Product; quantity: number }[]) => void;
}

export function EstimatorSection({ onLoadPresetToCart }: EstimatorSectionProps) {
  const { products, settings } = useStore();
  const [activePresetId, setActivePresetId] = useState<string>(ESTIMATOR_PRESETS[0].id);
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    ESTIMATOR_PRESETS[0].items.forEach((item) => {
      initial[item.productId] = item.quantity;
    });
    return initial;
  });
  const [region, setRegion] = useState<'delhi-ncr' | 'pan-india'>('delhi-ncr');
  const [loadedToast, setLoadedToast] = useState(false);

  const selectPreset = (presetId: string) => {
    const preset = ESTIMATOR_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(presetId);
    const next: Record<string, number> = {};
    preset.items.forEach((item) => {
      next[item.productId] = item.quantity;
    });
    setQuantities(next);
    setLoadedToast(false);
  };

  const updateQty = (productId: string, delta: number) => {
    setQuantities((prev) => {
      const nextVal = Math.max(0, (prev[productId] || 0) + delta);
      return { ...prev, [productId]: nextVal };
    });
    setLoadedToast(false);
  };

  const resetCurrent = () => selectPreset(activePresetId);

  const lineItems = useMemo(() => {
    return products
      .filter((p) => (quantities[p.id] || 0) > 0)
      .map((p) => ({
        product: p,
        quantity: quantities[p.id] || 0,
        lineTotal: p.price * (quantities[p.id] || 0),
      }));
  }, [products, quantities]);

  const totalUnits = lineItems.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = lineItems.reduce((sum, l) => sum + l.lineTotal, 0);
  const discountRate = getVolumeDiscountRate(totalUnits);
  const discountAmount = Math.round(subtotal * discountRate);
  const discountedSubtotal = subtotal - discountAmount;
  const gstAmount = Math.round(discountedSubtotal * (settings.gstRatePercent / 100));
  const estimatedGrandTotal = discountedSubtotal + gstAmount;

  const handleLoadToCart = () => {
    if (lineItems.length === 0) return;
    onLoadPresetToCart(lineItems.map((l) => ({ product: l.product, quantity: l.quantity })));
    setLoadedToast(true);
    window.setTimeout(() => setLoadedToast(false), 3000);
  };

  return (
    <section id="estimator" className="border-b border-slate-200 bg-[#F3F7FC] py-14 sm:py-16">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold text-[#0052CC]">Bulk Procurement Planner</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#071D49] sm:text-3xl">
              Workspace Fit-Out &amp; Volume Estimator
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Pick a room template or adjust unit counts to unlock automatic 5%–12% bulk pricing and{' '}
              {settings.gstRatePercent}% GST input-credit estimates.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1 self-start rounded-lg bg-slate-200/80 p-1">
            <button
              type="button"
              onClick={() => setRegion('delhi-ncr')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                region === 'delhi-ncr'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Delhi NCR (2–5 Days)
            </button>
            <button
              type="button"
              onClick={() => setRegion('pan-india')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                region === 'pan-india'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pan-India Freight (6–12 Days)
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ESTIMATOR_PRESETS.map((preset) => {
            const active = preset.id === activePresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset.id)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#0052CC] bg-white shadow-sm'
                    : 'border-slate-200 bg-white/70 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <span
                  className={`font-display text-sm font-semibold ${
                    active ? 'text-[#0052CC]' : 'text-slate-900'
                  }`}
                >
                  {preset.title}
                </span>
                <span className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {preset.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white lg:col-span-8">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <span className="text-sm font-semibold text-slate-900">
                Bill of Materials ({lineItems.length} Active Lines)
              </span>
              <button
                type="button"
                onClick={resetCurrent}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0052CC]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <div className="max-h-[360px] divide-y divide-slate-100 overflow-y-auto">
              {products.slice(0, 14).map((product) => {
                const qty = quantities[product.id] || 0;
                return (
                  <div
                    key={product.id}
                    className={`flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition-colors ${
                      qty > 0 ? 'bg-white' : 'bg-slate-50/40'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{product.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        <span className="font-mono tabular-nums">{formatINR(product.price)}</span> /{' '}
                        {product.unit} · {product.specs.dimensions}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-4">
                      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                        <button
                          type="button"
                          onClick={() => updateQty(product.id, -1)}
                          aria-label={`Decrease quantity for ${product.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-9 text-center font-mono text-xs font-semibold tabular-nums text-slate-900">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(product.id, 1)}
                          aria-label={`Increase quantity for ${product.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="w-24 text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {qty > 0 ? formatINR(product.price * qty) : '—'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Commercial Summary</p>
              <h3 className="mt-1 font-display text-lg font-semibold text-slate-900">
                Fit-Out Cost Breakdown
              </h3>

              <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">Total Units</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">
                    {totalUnits} pcs
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">Gross Ex-Works</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">
                    {formatINR(subtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">
                    Volume Savings ({Math.round(discountRate * 100)}%)
                  </dt>
                  <dd className="font-mono font-medium tabular-nums text-[#0052CC]">
                    -{formatINR(discountAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">GST ({settings.gstRatePercent}%)</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">
                    {formatINR(gstAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                  <dt className="font-semibold text-slate-900">Estimated Total</dt>
                  <dd className="font-mono text-xl font-bold tabular-nums text-slate-900">
                    {formatINR(estimatedGrandTotal)}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-xs leading-relaxed text-slate-500">
                {region === 'delhi-ncr'
                  ? 'Free Daryaganj fleet delivery & on-site leveling included across Delhi, Noida, Gurugram & Faridabad.'
                  : 'Crated pallet dispatch via insured surface transport across India; unloading support available.'}
              </p>
            </div>

            <div className="mt-6">
              <button
                type="button"
                disabled={lineItems.length === 0}
                onClick={handleLoadToCart}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#071D49] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0052CC] disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {loadedToast ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Loaded Into Cart</span>
                  </>
                ) : (
                  <>
                    <span>Add Estimate to Cart</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
