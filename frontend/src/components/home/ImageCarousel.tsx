"use client";

import { FC, useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ImageCarouselProps {
  options: {
    images: { image: string; link: string; title?: string }[];
  };
}

const INTERVAL = 5000;
const DURATION = 700;

/**
 * Imagen de una diapositiva. Se piden todas al cargar la página: con carga diferida el
 * navegador recién las bajaba al aparecer y el banner se veía vacío. Si una falla, reintenta.
 */
function BannerImage({ src, alt, first }: { src: string; alt: string; first: boolean }) {
  const [intento, setIntento] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return (
    <Image
      key={intento}
      src={src}
      alt={alt}
      fill
      draggable={false}
      className="object-cover"
      loading="eager"
      fetchPriority={first ? "high" : "low"}
      sizes="(min-width: 1024px) 75vw, 100vw"
      onError={() => {
        if (intento < 3) timer.current = setTimeout(() => setIntento(intento + 1), 800 * (intento + 1));
      }}
    />
  );
}

/**
 * Carrusel de banners (Configuración > Temas > Banner principal).
 * Las diapositivas se deslizan de derecha a izquierda y el ciclo es continuo:
 * se clona la primera al final y, al llegar a ella, se salta sin animación al inicio.
 */
const ImageCarousel: FC<ImageCarouselProps> = ({ options }) => {
  const images = Array.isArray(options?.images) ? options.images : [];
  const count = images.length;

  const [index, setIndex] = useState(0); // 0..count (count = clon de la primera)
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const startX = useRef<number | null>(null);

  const getFullImageUrl = useCallback((imagePath: string): string => {
    if (!imagePath) return "";
    if (/^https?:\/\//.test(imagePath)) return imagePath;
    const base = process.env.NEXT_PUBLIC_BAGISTO_ENDPOINT;
    if (!base) return "";
    return `${base.replace(/\/$/, "")}/${imagePath.replace(/^\//, "")}`;
  }, []);

  const next = useCallback(() => {
    setAnimate(true);
    setIndex((i) => Math.min(i + 1, count));
  }, [count]);

  const prev = useCallback(() => {
    if (index === 0) {
      // Salta sin animación al clon final y retrocede desde ahí.
      setAnimate(false);
      setIndex(count);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        setAnimate(true);
        setIndex(count - 1);
      }));
    } else {
      setAnimate(true);
      setIndex(index - 1);
    }
  }, [index, count]);

  useEffect(() => {
    if (paused || count <= 1) return;
    const t = setInterval(next, INTERVAL);
    return () => clearInterval(t);
  }, [paused, count, next]);

  // Al terminar de mostrar el clon, vuelve al inicio sin animación.
  useEffect(() => {
    if (count > 1 && index === count) {
      const t = setTimeout(() => {
        setAnimate(false);
        setIndex(0);
      }, DURATION);
      return () => clearTimeout(t);
    }
  }, [index, count]);

  if (count === 0) return null;

  const slides = count > 1 ? [...images, images[0]] : images;
  const active = index % count;

  const onUp = (x: number) => {
    if (startX.current === null) return;
    const d = startX.current - x;
    if (d > 50) next();
    else if (d < -50) prev();
    startX.current = null;
  };

  return (
    <section className="w-full">
      <div
        className="group relative w-full select-none overflow-clip rounded-lg bg-gradient-to-br from-brand-dark to-brand" style={{ aspectRatio: "1600 / 560" }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => onUp(e.changedTouches[0].clientX)}
        onMouseDown={(e) => (startX.current = e.clientX)}
        onMouseUp={(e) => onUp(e.clientX)}
      >
        <div
          className="flex h-full"
          style={{
            transform: `translateX(-${index * 100}%)`,
            transition: animate ? `transform ${DURATION}ms ease-in-out` : "none",
          }}
        >
          {slides.map((img, i) => {
            const alt = img.title || `Banner ${(i % count) + 1}`;
            const pic = (
              <div className="relative h-full w-full">
                <BannerImage src={getFullImageUrl(img.image)} alt={alt} first={i === 0} />
              </div>
            );
            return (
              <div key={`${img.image}-${i}`} className="h-full w-full shrink-0" aria-hidden={i === count}>
                {img.link ? (
                  <Link href={`/search/${img.link}`} className="block h-full w-full" aria-label={`Ver ${alt}`} draggable={false}>
                    {pic}
                  </Link>
                ) : (
                  pic
                )}
              </div>
            );
          })}
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Anterior"
              className="absolute left-3 top-1/2 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-md bg-white/85 text-brand-dark opacity-0 shadow transition hover:bg-white group-hover:opacity-100 md:flex"
            >
              <ChevronLeft size={22} aria-hidden />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Siguiente"
              className="absolute right-3 top-1/2 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-md bg-white/85 text-brand-dark opacity-0 shadow transition hover:bg-white group-hover:opacity-100 md:flex"
            >
              <ChevronRight size={22} aria-hidden />
            </button>
            <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/30 px-2.5 py-1.5 backdrop-blur-sm">
              {images.map((img, i) => (
                <button
                  key={`${img.image}-${i}`}
                  type="button"
                  onClick={() => {
                    setAnimate(true);
                    setIndex(i);
                  }}
                  aria-label={`Ir a la diapositiva ${i + 1}`}
                  aria-current={i === active}
                  className={`h-2 rounded-full transition-all ${i === active ? "w-7 bg-white" : "w-2 bg-white/55 hover:bg-white/80"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default ImageCarousel;
