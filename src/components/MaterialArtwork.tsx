import React, { useState } from 'react';
import {
  BrickWall,
  Building2,
  Droplets,
  Hammer,
  HardHat,
  Home,
  Layers,
  PaintBucket,
  Package,
  Truck,
  Wrench,
  Zap,
} from 'lucide-react';

export function PrabhaLogo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none shrink-0">
      <svg
        width="38"
        height="34"
        viewBox="0 0 42 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M3 31C11 26.5 28 24 39 27"
          stroke={light ? '#13C9E8' : '#073B78'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <rect x="8" y="13" width="6" height="14" rx="1" fill={light ? '#93C5FD' : '#0B4A91'} />
        <rect x="16" y="6" width="8" height="20" rx="1" fill={light ? '#FFFFFF' : '#073B78'} />
        <rect x="26" y="10" width="6" height="16" rx="1" fill="#13C9E8" />
        <path d="M18 10H22M18 14H22M18 18H22" stroke={light ? '#073B78' : '#FFFFFF'} strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold text-[17px] tracking-tight ${
            light ? 'text-white' : 'text-[#073B78]'
          }`}
        >
          PRABHA
        </span>
        <span
          className={`font-display font-semibold text-[11px] tracking-[0.14em] ${
            light ? 'text-[#13C9E8]' : 'text-[#0B4A91]'
          }`}
        >
          AGENCIES
        </span>
      </div>
    </div>
  );
}

export function CategoryIconVisual({ iconKey, className = 'w-8 h-8' }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case 'cement':
      return <Package className={className} />;
    case 'steel':
      return <Layers className={className} />;
    case 'bricks':
      return <BrickWall className={className} />;
    case 'sand':
      return <Truck className={className} />;
    case 'plumbing':
      return <Droplets className={className} />;
    case 'electrical':
      return <Zap className={className} />;
    case 'tiles':
      return <Building2 className={className} />;
    case 'paints':
      return <PaintBucket className={className} />;
    case 'doors':
      return <Home className={className} />;
    case 'hardware':
      return <Wrench className={className} />;
    case 'roofing':
      return <HardHat className={className} />;
    case 'equipment':
      return <Hammer className={className} />;
    default:
      return <Package className={className} />;
  }
}

export function SafeMedia({
  src,
  alt,
  fallbackKey = 'cement',
  className = 'w-full h-full object-cover',
}: {
  src?: string;
  alt: string;
  fallbackKey?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F3F6FC] via-white to-[#E6EEF9] text-[#073B78] p-4">
        <div className="w-14 h-14 rounded-2xl bg-white shadow-sm border border-slate-200/80 flex items-center justify-center text-[#0B4A91]">
          <CategoryIconVisual iconKey={fallbackKey} className="w-7 h-7" />
        </div>
        <span className="mt-2 text-[11px] font-medium text-[#687386] text-center line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
