'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Galería con imagen principal, flechas, deslizamiento táctil y miniaturas.
// Con `autoPlay` (ms) avanza sola (se pausa al pasar el mouse y si el usuario prefiere menos movimiento).
export default function ImageGallery({
  images,
  alt,
  aspect = 'aspect-square',
  className = '',
  thumbnails = true,
  autoPlay = 0,
  dark = false,
  children,
}) {
  const list = images.filter(Boolean);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef(null);
  const count = list.length;

  const go = (next) => setIndex(((next % count) + count) % count);

  useEffect(() => {
    if (!autoPlay || count < 2 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), autoPlay);
    return () => clearInterval(id);
  }, [autoPlay, count, paused]);

  if (count === 0) return null;

  const arrowClass =
    'absolute top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-pochi-dark shadow flex items-center justify-center opacity-0 group-hover/gallery:opacity-100 focus-visible:opacity-100 transition-opacity';

  return (
    <div className={`space-y-3 ${className}`}>
      <div
        className={`relative group/gallery overflow-hidden rounded-2xl ${aspect} ${dark ? 'bg-pochi-dark' : 'bg-white border border-pochi-border'}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => (touchStart.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchStart.current == null || count < 2) return;
          const dx = e.changedTouches[0].clientX - touchStart.current;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
          touchStart.current = null;
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(index + 1);
          if (e.key === 'ArrowLeft') go(index - 1);
        }}
        role="region"
        aria-roledescription="galería"
        aria-label={alt}
      >
        {list.map((src, i) => (
          <img
            key={src}
            src={src}
            alt={count > 1 ? `${alt} — imagen ${i + 1} de ${count}` : alt}
            aria-hidden={i !== index}
            loading={i === 0 ? 'eager' : 'lazy'}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
              i === index ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}
        {children}

        {count > 1 && (
          <>
            <button type="button" onClick={() => go(index - 1)} aria-label="Imagen anterior" className={`${arrowClass} left-3`}>
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Imagen siguiente" className={`${arrowClass} right-3`}>
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5">
              {list.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Ver imagen ${i + 1}`}
                  aria-current={i === index}
                  className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-white' : 'w-2 bg-white/60 hover:bg-white'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {thumbnails && count > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {list.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => go(i)}
              aria-label={`Ver imagen ${i + 1}`}
              className={`w-16 h-16 md:w-20 md:h-20 shrink-0 rounded-xl overflow-hidden border-2 transition ${
                i === index ? 'border-pochi-orange' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img src={src} alt="" className="w-full h-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
