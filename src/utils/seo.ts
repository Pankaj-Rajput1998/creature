import { Product } from '../types';

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

export function updateSeoMeta(params: {
  title: string;
  description: string;
  canonicalPath?: string;
  ogImage?: string;
  breadcrumbs?: BreadcrumbEntry[];
  product?: Product | null;
}) {
  document.title = params.title;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const canonicalUrl = `${origin}${params.canonicalPath || '/'}`;

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', params.description);
  setMeta('meta[property="og:title"]', params.title);
  setMeta('meta[property="og:description"]', params.description);
  setMeta('meta[property="og:url"]', canonicalUrl);
  if (params.ogImage) {
    const absoluteImg = params.ogImage.startsWith('http')
      ? params.ogImage
      : `${origin}${params.ogImage.startsWith('/') ? '' : '/'}${params.ogImage}`;
    setMeta('meta[property="og:image"]', absoluteImg);
  }

  let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.rel = 'canonical';
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.href = canonicalUrl;

  const existingBreadcrumbLd = document.getElementById('cc-breadcrumb-jsonld');
  if (existingBreadcrumbLd) {
    existingBreadcrumbLd.remove();
  }
  if (params.breadcrumbs && params.breadcrumbs.length > 0) {
    const bScript = document.createElement('script');
    bScript.id = 'cc-breadcrumb-jsonld';
    bScript.type = 'application/ld+json';
    bScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: params.breadcrumbs.map((bc, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: bc.name,
        item: `${origin}${bc.path}`,
      })),
    });
    document.head.appendChild(bScript);
  }

  const existingLd = document.getElementById('cc-product-jsonld');
  if (existingLd) {
    existingLd.remove();
  }

  if (params.product) {
    const script = document.createElement('script');
    script.id = 'cc-product-jsonld';
    script.type = 'application/ld+json';
    const payload: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: params.product.name,
      sku: params.product.sku,
      brand: {
        '@type': 'Brand',
        name: params.product.brand || 'Creature Comforts',
      },
      description: params.product.summary,
      category: params.product.categoryLabel,
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: params.product.rating,
        reviewCount: Math.max(1, params.product.reviewCount),
      },
    };
    if (!params.product.priceOnRequest && params.product.price > 0) {
      payload.offers = {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: params.product.price,
        url: canonicalUrl,
        availability: params.product.inStock
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      };
    }
    script.textContent = JSON.stringify(payload);
    document.head.appendChild(script);
  }
}
