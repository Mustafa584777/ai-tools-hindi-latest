'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { resolveDisplayImageUrl } from '@/lib/utils';

interface BlogImageProps {
  src: string | undefined | null;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  fallbackSrc?: string;
}

function BlogImageInner({
  resolved,
  alt,
  fill = false,
  width,
  height,
  className = '',
  sizes = '(max-width: 768px) 100vw, 400px',
  priority = false,
  fallbackSrc = '',
}: Omit<BlogImageProps, 'src'> & { resolved: string }) {
  const [overrideSrc, setOverrideSrc] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const currentSrc = overrideSrc || resolved;
  const isDataUrl = currentSrc.startsWith('data:') || currentSrc.startsWith('blob:');

  const handleError = useCallback(async () => {
    if (retryCount === 0) {
      setRetryCount(1);
      if (currentSrc.includes('/wp-content/')) {
        try {
          const { getIdbImage } = await import('@/lib/idb');
          const localDataUrl = await getIdbImage(currentSrc);
          if (localDataUrl) {
            setOverrideSrc(localDataUrl);
            return;
          }
        } catch {}
      }
      if (currentSrc.startsWith('/wp-content/')) {
        setOverrideSrc(`https://aitoolhindi.online${currentSrc}`);
        return;
      }
      if (currentSrc.includes('aitoolhindi.online/wp-content/')) {
        const local = currentSrc.replace(/^https?:\/\/[^/]+(\/wp-content\/.+)$/, '$1');
        if (local !== currentSrc) {
          setOverrideSrc(local);
          return;
        }
      }
    }

    if (fallbackSrc && currentSrc !== fallbackSrc && !fallbackSrc.includes('picsum.photos')) {
      setOverrideSrc(fallbackSrc);
    } else {
      setFailed(true);
      setIsLoaded(true);
    }
  }, [currentSrc, fallbackSrc, retryCount]);

  useEffect(() => {
    if (failed) return;
    const el = imgRef.current;
    if (!el) return;
    let rafId: number | null = null;
    if (el.complete) {
      if (el.naturalWidth > 0) {
        rafId = requestAnimationFrame(() => setIsLoaded(true));
      } else {
        rafId = requestAnimationFrame(() => {
          void handleError();
        });
      }
    }
    const safetyTimer = setTimeout(() => {
      if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
        setIsLoaded(true);
      }
    }, 1200);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearTimeout(safetyTimer);
    };
  }, [currentSrc, failed, handleError]);

  if (failed || !currentSrc || currentSrc.includes('picsum.photos')) {
    return (
      <div
        role="img"
        aria-label={alt || 'AI Tool Hindi'}
        className={`${fill ? 'absolute inset-0' : 'w-full aspect-video rounded-xl'} bg-gradient-to-br from-[#FAF0E1] via-[#F6E4C8] to-[#F3D7AD] flex items-center justify-center p-4 text-center`}
      >
        <span className="text-xs sm:text-sm font-bold text-[#9A4410] line-clamp-2">
          {alt || 'AI Tool Hindi'}
        </span>
      </div>
    );
  }

  const imageElement = (
    <Image
      ref={imgRef}
      src={currentSrc}
      alt={alt || 'AI tutorial thumbnail'}
      fill={fill}
      width={!fill ? width : undefined}
      height={!fill ? height : undefined}
      className={`${className} transition-opacity duration-200 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
      sizes={sizes}
      priority={priority}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'low'}
      decoding="async"
      unoptimized={isDataUrl || currentSrc.startsWith('/wp-content/')}
      referrerPolicy="no-referrer"
      onLoad={() => setIsLoaded(true)}
      onError={handleError}
    />
  );

  if (fill) {
    return (
      <>
        {!isLoaded && (
          <span
            aria-hidden="true"
            className="absolute inset-0 img-skeleton-loading pointer-events-none"
          />
        )}
        {imageElement}
      </>
    );
  }

  return (
    <span className="relative block w-full overflow-hidden rounded-xl">
      {!isLoaded && (
        <span
          aria-hidden="true"
          className="absolute inset-0 img-skeleton-loading pointer-events-none"
        />
      )}
      {imageElement}
    </span>
  );
}

export default function BlogImage(props: BlogImageProps) {
  const resolved = resolveDisplayImageUrl(props.src);
  return <BlogImageInner key={resolved} {...props} resolved={resolved} />;
}
