'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ZoomIn } from 'lucide-react';
import LazyImage from '@/components/ui/LazyImage';
import ImageLightbox, { LightboxImageItem } from '@/components/ui/ImageLightbox';

interface ProductCardImageProps {
  href: string;
  src: string;
  alt: string;
  title?: string;
  subtitle?: string;
}

export function ProductCardImage({
  href,
  src,
  alt,
  title,
  subtitle,
}: ProductCardImageProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative aspect-[4/3] w-full bg-stonebg border-b border-rule overflow-hidden">
      <Link
        href={href}
        className="relative w-full h-full flex items-center justify-center block"
      >
        <LazyImage
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-contain p-4 group-hover:scale-[1.03] transition-transform duration-300"
        />
      </Link>

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={`Zoom preview ${alt}`}
        title="Click to zoom preview"
        className="absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-surface/95 hover:bg-terracotta text-ink hover:text-white border border-rule hover:border-terracotta text-[11px] font-mono font-semibold shadow-sm opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition"
      >
        <ZoomIn className="w-3.5 h-3.5" />
        <span>Zoom</span>
      </button>

      <ImageLightbox
        items={[{ src, alt, title: title || alt, subtitle }]}
        currentIndex={open ? 0 : null}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

interface ProductDetailGalleryProps {
  images: string[];
  productName: string;
  sku?: string | null;
}

export function ProductDetailGallery({
  images,
  productName,
  sku,
}: ProductDetailGalleryProps) {
  const validImages = images.filter((img) => Boolean(img && img.trim()));
  const gallery =
    validImages.length > 0 ? validImages : ['/images/products/glass-wool-blanket.webp'];

  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const lightboxItems: LightboxImageItem[] = gallery.map((src, idx) => ({
    src,
    alt: `${productName}${gallery.length > 1 ? ` (${idx + 1}/${gallery.length})` : ''}`,
    title: productName,
    subtitle: sku ? `SKU: ${sku}` : undefined,
  }));

  return (
    <div className="lg:col-span-6 bg-stonebg border-b lg:border-b-0 lg:border-r border-rule flex flex-col">
      <button
        type="button"
        onClick={() => setLightboxIdx(activeIdx)}
        aria-label={`Zoom preview ${productName}`}
        className="relative aspect-square w-full flex items-center justify-center p-6 group cursor-zoom-in text-left"
      >
        <LazyImage
          src={gallery[activeIdx]}
          alt={productName}
          fill
          priority={true}
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-contain p-6 group-hover:scale-[1.02] transition-transform duration-300"
        />
        <span className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface/95 group-hover:bg-terracotta text-ink group-hover:text-white border border-rule group-hover:border-terracotta font-mono text-[11px] font-semibold shadow-sm transition">
          <ZoomIn className="w-3.5 h-3.5" />
          <span>Click to Zoom</span>
        </span>
      </button>

      {gallery.length > 1 && (
        <div className="px-4 py-3 bg-surface/80 border-t border-rule flex items-center gap-2 overflow-x-auto">
          {gallery.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`relative w-14 h-14 rounded overflow-hidden border bg-stonebg flex-shrink-0 transition ${
                idx === activeIdx
                  ? 'border-terracotta ring-1 ring-terracotta'
                  : 'border-rule hover:border-ink/50'
              }`}
            >
              <Image
                src={img}
                alt={`${productName} view ${idx + 1}`}
                width={56}
                height={56}
                className="w-full h-full object-contain p-1"
              />
            </button>
          ))}
        </div>
      )}

      <div className="px-5 py-3 bg-surface border-t border-rule flex items-center justify-between font-mono text-[11px]">
        <span className="text-graphite uppercase">DIRECT FACTORY SPECIFICATION</span>
        {sku && <span className="font-bold text-ink">SKU: {sku}</span>}
      </div>

      <ImageLightbox
        items={lightboxItems}
        currentIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={(idx) => {
          setLightboxIdx(idx);
          setActiveIdx(idx);
        }}
      />
    </div>
  );
}
