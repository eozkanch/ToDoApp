const COLORS = ['var(--accent)', 'var(--sun)', '#ec4899', '#10b981'];

/** A small spray of dots from an element, for the moment a task is finished. */
export function burst(from: Element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = from.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const dot = document.createElement('span');
    const size = 4 + (i % 3) * 2;
    dot.setAttribute('aria-hidden', 'true');
    Object.assign(dot.style, {
      position: 'fixed',
      left: `${box.x + box.width / 2 - size / 2}px`,
      top: `${box.y + box.height / 2 - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '99px',
      background: COLORS[i % COLORS.length],
      pointerEvents: 'none',
      zIndex: '60',
    });
    document.body.append(dot);
    const angle = (i / 14) * Math.PI * 2;
    const reach = 26 + (i % 4) * 9;
    dot.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        {
          transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px) scale(0)`,
          opacity: 0,
        },
      ],
      { duration: 620, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
    ).onfinish = () => dot.remove();
  }
}
