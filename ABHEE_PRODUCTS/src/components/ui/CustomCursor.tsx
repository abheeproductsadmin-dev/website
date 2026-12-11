import { useEffect, useState } from 'react';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [mode, setMode] = useState<'default' | 'pointer' | 'media'>('default');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);
      const target = e.target as HTMLElement | null;
      if (!target) {
        setMode('default');
        return;
      }
      if (target.closest('[data-cursor="media"]')) {
        setMode('media');
      } else if (target.closest('a, button, input, select, textarea, [role="button"]')) {
        setMode('pointer');
      } else {
        setMode('default');
      }
    };

    const onLeave = () => setVisible(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!enabled || !visible) return null;

  const size = mode === 'media' ? 40 : mode === 'pointer' ? 28 : 14;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 z-[90] pointer-events-none hidden lg:flex items-center justify-center rounded-full transition-[width,height,background-color,border-color,opacity] duration-150 ease-out"
      style={{
        width: size,
        height: size,
        transform: `translate3d(${pos.x - size / 2}px, ${pos.y - size / 2}px, 0)`,
        backgroundColor:
          mode === 'media'
            ? 'rgba(207, 15, 15, 0.9)'
            : mode === 'pointer'
              ? 'rgba(255, 229, 42, 0.35)'
              : 'rgba(207, 15, 15, 0.75)',
        border: mode === 'pointer' ? '1.5px solid #CF0F0F' : 'none',
      }}
    >
      {mode === 'media' && <span className="text-white font-heading text-lg leading-none">+</span>}
    </div>
  );
}
