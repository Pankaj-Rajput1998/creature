import { ArrowRight, ChevronRight } from 'lucide-react';
import { STUDIO_IMAGES, formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CategoryId, PageRoute, Product } from '../types';

interface CollectionsPageProps {
  onNavigate: (page: PageRoute, param?: string) => void;
  onSelectCategory: (catId: CategoryId) => void;
  onOpenProduct: (product: Product) => void;
}

const ARCHITECTURAL_COLLECTIONS = [
  {
    id: 'executive-suite',
    kicker: 'Collection 01 · Leadership & Boardrooms',
    title: 'The Executive Suite',
    description:
      'High-back leather director chairs, L-shaped architectural walnut desks with integrated credenzas, and boardroom tables crafted for C-suite poise.',
    image: STUDIO_IMAGES.execDesk,
    categoryId: 'executive-chairs' as CategoryId,
    productIds: ['executive-revolving-chair', 'architect-executive-desk-suite', 'high-back-director-chair'],
  },
  {
    id: 'precision-storage',
    kicker: 'Collection 02 · Archives & Lockers',
    title: 'Precision Steel Storage',
    description:
      '7-tank anti-rust CRCA steel almirahs, fire-resistant 4-drawer vertical filing cabinets, and multi-compartment ventilated staff lockers.',
    image: STUDIO_IMAGES.fileCabinets,
    categoryId: 'file-cabinets' as CategoryId,
    productIds: ['office-steel-almirah-dualtone', 'vertical-filing-cabinet-4d', 'staff-lockers-15d'],
  },
  {
    id: 'ergonomic-engineering',
    kicker: 'Collection 03 · All-Day Seating',
    title: 'Ergonomic Task Seating',
    description:
      'Korean breathable mesh chairs paired with dynamic lumbar tensioning and Class-4 hydraulics built for extended engineering & IT studio sessions.',
    image: STUDIO_IMAGES.chair,
    categoryId: 'ergonomic-chairs' as CategoryId,
    productIds: ['ergonomic-lumbar-mesh-chair', 'office-staff-ergonomic-chair', 'cantilever-visitor-chair'],
  },
  {
    id: 'boardroom-lobby',
    kicker: 'Collection 04 · Boardrooms & Reception Foyers',
    title: 'Boardrooms & Reception Architecture',
    description:
      'Clean-lined conference suites with integrated power boxes, acoustic reception desks, and institutional library shelving systems.',
    image: STUDIO_IMAGES.boardroom,
    categoryId: 'conference-room-furniture' as CategoryId,
    productIds: ['boardroom-conference-table-10p', 'executive-reception-counter', 'boardroom-conference-chair'],
  },
];

export function CollectionsPage({
  onNavigate,
  onSelectCategory,
  onOpenProduct,
}: CollectionsPageProps) {
  const { products } = useStore();

  return (
    <div className="bg-[#F3F7FC] pb-20">
      <section className="border-b border-[#E2E8F0] bg-white py-12">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#5B6B82]">
            <button type="button" onClick={() => onNavigate('home')} className="hover:text-[#0052CC]">
              Home
            </button>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-[#17253D]">Our Collections</span>
          </nav>

          <p className="mt-5 text-xs font-semibold tracking-[0.2em] text-[#0052CC] uppercase">
            Architectural Curation
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#071D49] sm:text-5xl">
            Curated Workspace Collections
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5B6B82]">
            Explore coordinated seating, executive desking, and steel storage families designed to
            bring cohesive architectural calm across corporate floors, clinics, and campuses.
          </p>
        </div>
      </section>

      <div className="w-full space-y-14 px-4 pt-12 sm:px-6 lg:px-10 xl:px-14">
        {ARCHITECTURAL_COLLECTIONS.map((col, idx) => {
          const items = col.productIds
            .map((id) => products.find((p) => p.id === id))
            .filter((p): p is Product => Boolean(p));

          return (
            <section
              key={col.id}
              className="grid grid-cols-1 gap-8 border border-[#E2E8F0] bg-white p-6 sm:p-8 lg:grid-cols-12"
            >
              <div className={`lg:col-span-5 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <div className="aspect-[4/3] overflow-hidden bg-[#F3F7FC]">
                  <img
                    src={col.image}
                    alt={col.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between lg:col-span-7">
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-[#0052CC] uppercase">
                    {col.kicker}
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-semibold text-[#071D49]">
                    {col.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#5B6B82]">{col.description}</p>

                  <div className="mt-6 divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onOpenProduct(item)}
                        className="flex w-full items-center justify-between gap-4 py-3 text-left transition-colors hover:bg-[#F3F7FC] px-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#17253D]">
                            {item.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#5B6B82]">
                            {item.sku} · {item.specs.dimensions}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#0052CC]">
                          {formatINR(item.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(col.categoryId);
                      onNavigate('category', col.categoryId);
                    }}
                    className="inline-flex items-center gap-2 rounded-sm bg-[#071D49] px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#0052CC]"
                  >
                    <span>Explore {col.title}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
