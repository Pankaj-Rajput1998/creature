import { useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { Product } from '../types';

interface CompareModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onAddToCart: (product: Product) => void;
}

export function CompareModal({
  open,
  products,
  onClose,
  onRemove,
  onAddToCart,
}: CompareModalProps) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open || products.length === 0) return null;

  const specRows: { label: string; getValue: (p: Product) => string }[] = [
    { label: 'Unit Price (Ex-Works)', getValue: (p) => `${formatINR(p.price)} / ${p.unit}` },
    { label: 'Minimum Order Qty', getValue: (p) => `${p.moq} ${p.unit}` },
    { label: 'Dimensions', getValue: (p) => p.specs.dimensions },
    { label: 'Steel / Material Gauge', getValue: (p) => p.specs.material },
    { label: 'Coating & Finish', getValue: (p) => p.specs.finishType },
    { label: 'Load Rating', getValue: (p) => p.specs.loadCapacity },
    { label: 'Lock Mechanism', getValue: (p) => p.specs.lockType },
    { label: 'Warranty', getValue: (p) => p.specs.warranty },
    { label: 'Dispatch Lead Time', getValue: (p) => p.specs.leadTime },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compare product specifications"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-5xl overflow-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Side-by-Side Specification Comparison
            </h2>
            <p className="text-xs text-slate-500">
              Comparing {products.length} selected item{products.length === 1 ? '' : 's'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="w-48 pb-4 pr-4 text-xs font-medium text-slate-500 align-bottom">
                  Parameter
                </th>
                {products.map((p) => (
                  <th key={p.id} className="w-60 pb-4 px-3 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] text-slate-500">{p.sku}</span>
                      <button
                        type="button"
                        onClick={() => onRemove(p.id)}
                        aria-label={`Remove ${p.name} from compare`}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 h-28 w-full overflow-hidden rounded-lg border border-slate-100 bg-white p-2">
                      <img
                        src={p.image}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <p className="mt-2 font-display text-sm font-semibold text-slate-900">
                      {p.name}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {specRows.map((row) => (
                <tr key={row.label}>
                  <td className="py-3 pr-4 text-xs font-medium text-slate-500">{row.label}</td>
                  {products.map((p) => (
                    <td
                      key={p.id}
                      className="px-3 py-3 text-xs font-medium text-slate-800 tabular-nums"
                    >
                      {row.getValue(p)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="pt-4 pr-4 text-xs font-medium text-slate-500">Action</td>
                {products.map((p) => (
                  <td key={p.id} className="px-3 pt-4">
                    <button
                      type="button"
                      onClick={() => onAddToCart(p)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0052CC] px-3 py-2 text-xs font-semibold text-white hover:bg-[#003D99]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add to Quote</span>
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
