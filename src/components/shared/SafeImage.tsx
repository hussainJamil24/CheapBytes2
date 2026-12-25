import { useState } from 'react';
import { Leaf, Utensils } from 'lucide-react';
import { isSafeImageUrl } from '../../utils/commerce';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  variant?: 'food' | 'avatar' | 'logo';
  eager?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  variant = 'food',
  eager = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src && isSafeImageUrl(src) ? src : null;

  if (!validSrc || failed) {
    const initials = (fallbackLabel || alt || 'CB')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? '')
      .join('');

    if (variant === 'avatar') {
      return (
        <div
          aria-label={alt}
          className={`flex items-center justify-center bg-primary-fixed text-on-primary-container font-bold select-none ${className}`}
        >
          <span className="text-xs tracking-wide">{initials || 'CB'}</span>
        </div>
      );
    }

    if (variant === 'logo') {
      return (
        <div
          aria-label={alt}
          className={`flex items-center justify-center bg-logo-cream text-primary ${className}`}
        >
          <Leaf className="w-5 h-5" />
        </div>
      );
    }

    return (
      <div
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-surface-container-low via-secondary-fixed/50 to-primary-fixed/50 text-on-surface-variant p-3 text-center select-none ${className}`}
      >
        <div className="w-10 h-10 rounded-full bg-white/80 flex items-center justify-center text-secondary">
          <Utensils className="w-5 h-5" />
        </div>
        <span className="text-[11px] font-semibold line-clamp-2 max-w-[140px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
