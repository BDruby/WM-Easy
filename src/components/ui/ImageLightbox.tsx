'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

export interface LightboxImageItem {
  src: string;
  alt: string;
  title?: string;
  subtitle?: string;
}

interface ImageLightboxProps {
  items: LightboxImageItem[];
  currentIndex: number | null;
  onClose: () => void;
  onNavigate?: (index: number) => void;
}

export default function ImageLightbox({
  items,
  currentIndex,
  onClose,
  onNavigate,
}: ImageLightboxProps) {
  const [mounted, setMounted] = useState(false);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, posX: 0, posY: 0 });

  const isOpen = currentIndex !== null && currentIndex >= 0 && currentIndex < items.length;
  const currentItem = isOpen ? items[currentIndex] : null;
  const hasMultiple = items.length > 1 && Boolean(onNavigate);

  useEffect(() => {
    setMounted(true);
  }, []);

  const resetTransform = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    resetTransform();
  }, [currentIndex, resetTransform]);

  const handleZoomIn = useCallback(() => {
    setScale((prev) => Math.min(3, Math.round((prev + 0.5) * 100) / 100));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((prev) => {
      const next = Math.max(0.75, Math.round((prev - 0.5) * 100) / 100);
      if (next <= 1) setPosition({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handlePrev = useCallback(() => {
    if (!hasMultiple || currentIndex === null || !onNavigate) return;
    onNavigate((currentIndex - 1 + items.length) % items.length);
  }, [hasMultiple, currentIndex, items.length, onNavigate]);

  const handleNext = useCallback(() => {
    if (!hasMultiple || currentIndex === null || !onNavigate) return;
    onNavigate((currentIndex + 1) % items.length);
  }, [hasMultiple, currentIndex, items.length, onNavigate]);

  // Keyboard navigation and body scroll lock
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === '+' || e.key === '=') {
        handleZoomIn();
      } else if (e.key === '-') {
        handleZoomOut();
      } else if (e.key === '0') {
        resetTransform();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, handlePrev, handleNext, handleZoomIn, handleZoomOut, resetTransform]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setScale((prev) => Math.min(3, Math.round((prev + 0.25) * 100) / 100));
    } else {
      setScale((prev) => {
        const next = Math.max(0.75, Math.round((prev - 0.25) * 100) / 100);
        if (next <= 1) setPosition({ x: 0, y: 0 });
        return next;
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (scale <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      posX: position.x,
      posY: position.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || scale <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPosition({
      x: dragStartRef.current.posX + dx,
      y: dragStartRef.current.posY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleToggleDoubleZoom = () => {
    if (scale > 1) {
      resetTransform();
    } else {
      setScale(2);
    }
  };

  if (!mounted || !isOpen || !currentItem) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentItem.title || currentItem.alt || 'Image Preview'}
      className="fixed inset-0 z-[100] flex flex-col bg-[#111315]/92 backdrop-blur-sm select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Toolbar */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 bg-[#16181A]/90 border-b border-white/10 text-white">
        <div className="min-w-0 flex items-center gap-3">
          {items.length > 1 && (
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/10 text-white/90 flex-shrink-0">
              {(currentIndex ?? 0) + 1} / {items.length}
            </span>
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">
              {currentItem.title || currentItem.alt}
            </div>
            {currentItem.subtitle && (
              <div className="font-mono text-[11px] text-white/60 truncate">
                {currentItem.subtitle}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={scale <= 0.75}
            title="Zoom Out (-)"
            className="p-2 rounded text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-30 transition"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs text-white/85 w-12 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={scale >= 3}
            title="Zoom In (+)"
            className="p-2 rounded text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-30 transition"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetTransform}
            title="Reset Zoom (0)"
            className="p-2 rounded text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <a
            href={currentItem.src}
            target="_blank"
            rel="noopener noreferrer"
            title="Open Original"
            className="p-2 rounded text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
          <div className="w-px h-5 bg-white/15 mx-1" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            title="Close (Esc)"
            className="p-2 rounded bg-white/10 hover:bg-[#C83E1B] text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div
        className="relative flex-1 flex items-center justify-center overflow-hidden p-4 sm:p-10"
        onWheel={handleWheel}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {hasMultiple && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous image"
            className="absolute left-3 sm:left-6 z-10 p-3 rounded bg-[#16181A]/80 hover:bg-[#C83E1B] text-white border border-white/15 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={handleToggleDoubleZoom}
          className={`relative max-w-[90vw] max-h-[78vh] flex items-center justify-center rounded bg-white/95 p-2 sm:p-3 shadow-2xl ${
            scale > 1
              ? isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : 'cursor-zoom-in'
          }`}
          style={{
            transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentItem.src}
            alt={currentItem.alt}
            draggable={false}
            onError={(e) => {
              const target = e.currentTarget;
              if (!target.dataset.fb) {
                target.dataset.fb = '1';
                target.src = '/images/products/glass-wool-blanket.webp';
              }
            }}
            className="max-w-[85vw] max-h-[74vh] w-auto h-auto object-contain block"
          />
        </div>

        {hasMultiple && (
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next image"
            className="absolute right-3 sm:right-6 z-10 p-3 rounded bg-[#16181A]/80 hover:bg-[#C83E1B] text-white border border-white/15 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip (for multi-image sets) or Shortcut Hint */}
      <div className="px-4 py-2.5 bg-[#16181A]/90 border-t border-white/10 flex items-center justify-center gap-3 overflow-x-auto">
        {hasMultiple && items.length <= 16 ? (
          items.map((item, idx) => (
            <button
              key={`${item.src}-${idx}`}
              type="button"
              onClick={() => onNavigate?.(idx)}
              className={`relative w-11 h-11 rounded overflow-hidden border-2 flex-shrink-0 bg-white transition ${
                idx === currentIndex
                  ? 'border-[#C83E1B] opacity-100 scale-105'
                  : 'border-white/20 opacity-60 hover:opacity-100'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt={item.alt}
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.fb) {
                    target.dataset.fb = '1';
                    target.src = '/images/products/glass-wool-blanket.webp';
                  }
                }}
                className="w-full h-full object-contain p-0.5"
              />
            </button>
          ))
        ) : (
          <span className="font-mono text-[11px] text-white/55">
            Scroll or +/- to zoom · Double-click to toggle 200% · Drag when zoomed · ESC to close
          </span>
        )}
      </div>
    </div>,
    document.body
  );
}
