import React, { useEffect, useRef, useState } from 'react';

/**
 * Its children only once near being seen, a box of the same size until then — for a costly editor below the fold;
 * kept once built.
 */
export const MountWhenNear: React.FC<{
  /** The box's class until then — the height the content will take. */
  className?: string;
  /** How far ahead of being seen it is built. */
  margin?: string;
  children: React.ReactNode;
}> = ({ className, margin = '200px', children }) => {
  const [near, setNear] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (near) return;
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { setNear(true); io.disconnect(); }
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [near, margin]);
  if (near) return <>{children}</>;
  return <div ref={box} className={className} aria-hidden />;
};
