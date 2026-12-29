/** Lets the glass panel under the mouse catch the light (see .glass in styles.css). */
export function followPointer() {
  let panel: HTMLElement | null = null;
  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      const next = (event.target as Element).closest<HTMLElement>('.glass');
      if (panel !== next) {
        panel?.style.removeProperty('--mx');
        panel?.style.removeProperty('--my');
        panel = next;
      }
      if (!panel) return;
      const box = panel.getBoundingClientRect();
      panel.style.setProperty('--mx', `${event.clientX - box.x}px`);
      panel.style.setProperty('--my', `${event.clientY - box.y}px`);
    },
    { passive: true },
  );
}
