import { useEffect, type RefObject } from 'react';

/**
 * Scroll-triggered entrance animations for the storefront.
 *
 * Elements are found automatically inside the given container (section
 * headings, the intro line under them, grid items and anything marked with
 * `data-reveal`). Only elements that start below the fold are animated, so the
 * first screen never flashes. Classes are added from JavaScript only, which
 * keeps every element visible when JS or motion is unavailable, and they are
 * removed again once the entrance finishes so the element's own hover
 * transitions keep working.
 *
 * Opt out for a subtree with `data-no-reveal`. Nothing runs when the visitor
 * prefers reduced motion.
 */
const CANDIDATES = [
  'section h2',
  'section h2 + p',
  '[class*="grid-cols"] > *',
  '[data-reveal]',
].join(',');

const DONE = 'data-reveal-done';
const MAX_STAGGER_STEPS = 6;
const STAGGER_MS = 80;
const DURATION_MS = 750;

export function useScrollReveal(containerRef: RefObject<HTMLElement | null>, routeKey: string) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root || typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timers = new Set<number>();

    const finish = (el: HTMLElement) => {
      el.classList.remove('abhee-reveal', 'abhee-reveal-pop', 'is-visible');
      el.style.removeProperty('--reveal-delay');
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          observer.unobserve(el);
          el.classList.add('is-visible');
          const delay = parseInt(el.style.getPropertyValue('--reveal-delay') || '0', 10) || 0;
          const t = window.setTimeout(() => {
            timers.delete(t);
            finish(el);
          }, DURATION_MS + delay + 80);
          timers.add(t);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );

    const tag = () => {
      const fold = window.innerHeight * 0.92;
      const found = root.querySelectorAll<HTMLElement>(CANDIDATES);
      found.forEach((el) => {
        if (el.hasAttribute(DONE) || el.closest('[data-no-reveal]')) return;
        // Don't stack a reveal inside an element that is already revealing.
        if (el.parentElement?.closest('.abhee-reveal')) return;
        el.setAttribute(DONE, '');
        if (el.getBoundingClientRect().top < fold) return;

        const parent = el.parentElement;
        const isGridItem = !!parent && /grid-cols/.test(parent.className) && parent.children.length >= 3;
        if (isGridItem) {
          const index = Array.prototype.indexOf.call(parent!.children, el) as number;
          el.style.setProperty('--reveal-delay', `${(index % MAX_STAGGER_STEPS) * STAGGER_MS}ms`);
          el.classList.add('abhee-reveal-pop');
        }
        el.classList.add('abhee-reveal');
        observer.observe(el);
      });
    };

    // Wait a frame so the route's scroll-to-top has happened before measuring.
    const raf = window.requestAnimationFrame(tag);

    // Catalogue data and filtered lists render after the first paint.
    let pending = 0;
    const mutation = new MutationObserver(() => {
      if (pending) return;
      pending = window.requestAnimationFrame(() => {
        pending = 0;
        tag();
      });
    });
    mutation.observe(root, { childList: true, subtree: true });

    return () => {
      window.cancelAnimationFrame(raf);
      if (pending) window.cancelAnimationFrame(pending);
      mutation.disconnect();
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      root.querySelectorAll<HTMLElement>('.abhee-reveal').forEach(finish);
      root.querySelectorAll<HTMLElement>(`[${DONE}]`).forEach((el) => el.removeAttribute(DONE));
    };
  }, [containerRef, routeKey]);
}
