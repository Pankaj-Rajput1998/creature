import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductVisualProps {
  src: string;
  alt: string;
  title: string;
  fit?: 'cover' | 'contain';
  className?: string;
}

export function ProductVisual({
  src,
  alt,
  title,
  fit = 'cover',
  className = '',
}: ProductVisualProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-[#F3F7FC] p-6 text-center text-[#5B6B82] ${className}`}
      >
        <Package className="mb-2 h-8 w-8 stroke-[1.5] text-slate-400" />
        <span className="text-xs font-medium text-[#17253D]">{title}</span>
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[#F3F7FC] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setHasError(true)}
        className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-105 ${
          fit === 'contain' ? 'bg-white object-contain p-3' : 'object-cover'
        }`}
      />
    </div>
  );
}
