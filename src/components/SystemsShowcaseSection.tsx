import { useState } from 'react';
import { ArrowUpRight, Lock, MoveHorizontal, Plus, Unlock } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';

interface SystemsShowcaseSectionProps {
  onInspectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function SystemsShowcaseSection({
  onInspectProduct,
  onAddToCart,
}: SystemsShowcaseSectionProps) {
  const { products } = useStore();
  const [compactorOpenBay, setCompactorOpenBay] = useState<number>(1);
  const [selectedCubbies, setSelectedCubbies] = useState<number[]>([2, 11, 24]);
  const [usbEnabled, setUsbEnabled] = useState(true);

  const compactorProduct =
    products.find((p) => p.id === 'compactor-shelving-system') || products[0];
  const mobileLockerProduct =
    products.find((p) => p.id === 'mobile-locker-60-door') || products[1] || products[0];

  const toggleCubby = (idx: number) => {
    setSelectedCubbies((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  return (
    <section id="systems" className="bg-[#071D49] py-14 text-white sm:py-16">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
        <div className="grid grid-cols-1 gap-8 border-b border-white/10 pb-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-medium tracking-wide text-[#7DD3FC]">
              Engineering &amp; Custom Systems
            </p>
            <h2
              className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl"
              style={{ textWrap: 'balance' }}
            >
              Built from Prime CRCA Steel. Tested for Industrial Loads.
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-4 lg:col-span-6">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="font-mono text-xl font-bold tabular-nums text-white">7-Tank</p>
              <p className="mt-1 text-xs text-slate-400">Anti-rust phosphating &amp; powder coat</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="font-mono text-xl font-bold tabular-nums text-white">14–22 SWG</p>
              <p className="mt-1 text-xs text-slate-400">Heavy-gauge prime steel sheets</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="font-mono text-xl font-bold tabular-nums text-white">4.7 / 5</p>
              <p className="mt-1 text-xs text-slate-400">Verified across 148 B2B installations</p>
            </div>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Demo 1: Compactor Shelving System */}
          {compactorProduct && (
            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#151D31] p-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-400">
                      SKU {compactorProduct.sku} · Space-Saving Archive
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-white">
                      {compactorProduct.name}
                    </h3>
                  </div>
                  <span className="shrink-0 font-mono text-base font-semibold tabular-nums text-white">
                    {formatINR(compactorProduct.price)}
                  </span>
                </div>

                <p className="mt-2 text-sm text-slate-300">
                  Click an aisle bay below to test carriage movement along floor tracks—saving up to
                  80% floor footprint versus static shelving.
                </p>

                <div className="mt-5 rounded-xl border border-white/10 bg-[#071D49] p-5">
                  <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                      <MoveHorizontal className="h-3.5 w-3.5 text-sky-400" />
                      <span>Open Aisle: Bay {compactorOpenBay + 1}</span>
                    </span>
                    <span className="font-mono tabular-nums">12 ft Track Span</span>
                  </div>

                  <div className="grid grid-cols-5 gap-2 rounded-lg border border-white/10 bg-black/30 p-3">
                    {[0, 1, 2, 3, 4].map((bayIdx) => {
                      const isOpenTarget = bayIdx === compactorOpenBay;
                      const shiftClass =
                        bayIdx > compactorOpenBay ? 'translate-x-2' : '-translate-x-1';
                      return (
                        <button
                          key={bayIdx}
                          type="button"
                          onClick={() => setCompactorOpenBay(bayIdx)}
                          className={`flex h-28 flex-col items-center justify-between rounded border p-2 text-center transition-transform duration-200 ${shiftClass} ${
                            isOpenTarget
                              ? 'border-sky-400 bg-[#0052CC] text-white shadow-sm'
                              : 'border-white/15 bg-[#1E293B] text-slate-300 hover:border-white/30'
                          }`}
                        >
                          <span className="font-mono text-[11px] font-semibold">
                            R{bayIdx + 1}
                          </span>
                          <div className="w-full space-y-1">
                            <div className="h-1 w-full rounded-sm bg-white/25" />
                            <div className="h-1 w-full rounded-sm bg-white/25" />
                            <div className="h-1 w-full rounded-sm bg-white/25" />
                          </div>
                          <span className="text-[10px]">
                            {isOpenTarget ? 'Open' : 'Locked'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => onInspectProduct(compactorProduct)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  <span>View Full Specs</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onAddToCart(compactorProduct)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#071D49] hover:bg-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add to Cart</span>
                </button>
              </div>
            </div>
          )}

          {/* Demo 2: 60-Compartment Mobile Locker */}
          {mobileLockerProduct && (
            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#151D31] p-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-400">
                      SKU {mobileLockerProduct.sku} · Cleanroom &amp; Exam Security
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-white">
                      {mobileLockerProduct.name}
                    </h3>
                  </div>
                  <span className="shrink-0 font-mono text-base font-semibold tabular-nums text-white">
                    {formatINR(mobileLockerProduct.price)}
                  </span>
                </div>

                <p className="mt-2 text-sm text-slate-300">
                  Click any door in this 30-bay preview to toggle individual cam locks or enable
                  internal USB-A/C charging buses.
                </p>

                <div className="mt-5 rounded-xl border border-white/10 bg-[#071D49] p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono tabular-nums text-slate-300">
                      {selectedCubbies.length} Door(s) Open · 60 Bays Total
                    </span>
                    <button
                      type="button"
                      onClick={() => setUsbEnabled((prev) => !prev)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                        usbEnabled
                          ? 'border-sky-400/50 bg-[#0052CC]/40 text-sky-200'
                          : 'border-white/15 text-slate-400'
                      }`}
                    >
                      USB Charging: {usbEnabled ? 'Enabled' : 'Standard'}
                    </button>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5">
                    {Array.from({ length: 30 }, (_, idx) => {
                      const num = idx + 1;
                      const isOpen = selectedCubbies.includes(num);
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => toggleCubby(num)}
                          aria-label={`Locker compartment ${num} ${isOpen ? 'unlocked' : 'locked'}`}
                          className={`flex h-9 items-center justify-between rounded border px-1.5 font-mono text-[10px] transition-colors ${
                            isOpen
                              ? 'border-sky-400 bg-[#0052CC] font-semibold text-white'
                              : 'border-white/10 bg-[#1E293B] text-slate-400 hover:border-white/25'
                          }`}
                        >
                          <span>{String(num).padStart(2, '0')}</span>
                          {isOpen ? (
                            <Unlock className="h-2.5 w-2.5 shrink-0" />
                          ) : (
                            <Lock className="h-2.5 w-2.5 shrink-0 text-slate-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => onInspectProduct(mobileLockerProduct)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  <span>View Full Specs</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onAddToCart(mobileLockerProduct)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#071D49] hover:bg-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add to Cart</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
