"use client";

import { Children, ReactNode } from "react";

/**
 * Lista vertical que se desplaza sola hacia arriba en bucle y se detiene al pasar el mouse.
 * Si hay pocos elementos no se mueve.
 */
export default function FeaturedTicker({ children, visible = 3 }: { children: ReactNode; visible?: number }) {
  const items = Children.toArray(children);
  const moving = items.length >= Math.min(3, visible);
  const seconds = Math.max(items.length * 4, 12);

  return (
    <div className="group relative overflow-hidden" style={{ height: moving ? `${visible * 80}px` : undefined }}>
      <style>{`@keyframes featured-up{from{transform:translateY(0)}to{transform:translateY(-50%)}}
@media (prefers-reduced-motion: reduce){.featured-track{animation:none!important}}`}</style>
      <ul
        className="featured-track divide-y divide-neutral-100 dark:divide-neutral-800 group-hover:[animation-play-state:paused]"
        style={moving ? { animation: `featured-up ${seconds}s linear infinite` } : undefined}
      >
        {items}
        {moving && items.map((it, i) => <li key={`dup-${i}`} aria-hidden>{(it as React.ReactElement<{ children?: ReactNode }>).props.children}</li>)}
      </ul>
    </div>
  );
}
