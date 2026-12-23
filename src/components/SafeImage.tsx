import { memo, useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  initials?: string;
  priority?: boolean;
}

export const SafeImage = memo(function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  initials,
  priority = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    if (initials) {
      return (
        <div
          className={`flex items-center justify-center bg-gradient-to-br from-[#E5B869]/20 via-[#1B1B20] to-[#141417] text-[#E5B869] font-display font-bold tracking-tight select-none ${className}`}
          role="img"
          aria-label={alt}
        >
          <span className="text-base">{initials}</span>
        </div>
      );
    }
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#141417] text-zinc-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="h-5 w-5 text-zinc-600 mb-1" aria-hidden="true" />
        <span className="text-[11px] font-medium px-2 text-center truncate max-w-full">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
});
