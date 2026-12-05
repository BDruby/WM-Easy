'use client';

import React, { useState, useEffect } from 'react';
import Image, { ImageProps } from 'next/image';

interface LazyImageProps extends Omit<ImageProps, 'onLoadingComplete' | 'onError'> {
  fallbackSrc?: string;
  containerClassName?: string;
}

export default function LazyImage({
  src,
  alt,
  fill,
  width,
  height,
  className = '',
  containerClassName = '',
  priority = false,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  fallbackSrc = '/images/products/glass-wool-blanket.webp',
  ...rest
}: LazyImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setError(false);
  }, [src]);

  const currentSrc = error ? fallbackSrc : (src || fallbackSrc);

  return (
    <div className={`relative overflow-hidden ${fill ? 'w-full h-full' : ''} ${containerClassName}`}>
      {/* Skeleton Shimmer Blur Placeholder */}
      {!loaded && (
        <div className="absolute inset-0 bg-slate-800/60 dark:bg-slate-800/80 light:bg-slate-200 animate-pulse z-0 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-brand-accent/30 border-t-brand-accent animate-spin" />
        </div>
      )}

      <Image
        src={currentSrc}
        alt={alt || 'ArmorTherm Thermal Insulation'}
        fill={fill}
        width={!fill ? width : undefined}
        height={!fill ? height : undefined}
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        sizes={sizes}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setError(true);
          setLoaded(true);
        }}
        className={`transition-all duration-500 ease-out z-10 ${
          loaded ? 'opacity-100 scale-100 filter-none' : 'opacity-0 scale-95 blur-sm'
        } ${className}`}
        {...rest}
      />
    </div>
  );
}
