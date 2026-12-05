import { X } from 'lucide-react';
import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  kicker?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/** Bottom sheet: slides up from the bottom, easy to reach with a thumb. */
export function Sheet({ open, onClose, title, subtitle, kicker, children, footer, className = '' }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [open, onClose]);

  // Keep the sheet above the iPhone keyboard: size the backdrop to the visible area.
  const backdrop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return;
    const fit = () => {
      const el = backdrop.current;
      if (!el) return;
      el.style.top = `${vv.offsetTop}px`;
      el.style.height = `${vv.height}px`;
    };
    fit();
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    return () => {
      vv.removeEventListener('resize', fit);
      vv.removeEventListener('scroll', fit);
    };
  }, [open]);

  // Swipe the top of the sheet down to close it, like an iPhone sheet.
  const sheet = useRef<HTMLDivElement>(null);
  const pull = useRef<{ y: number; dy: number } | null>(null);
  const onPullStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, a')) return;
    pull.current = { y: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPullMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pull.current || !sheet.current) return;
    pull.current.dy = Math.max(0, e.clientY - pull.current.y);
    sheet.current.style.transition = 'none';
    sheet.current.style.transform = `translateY(${pull.current.dy}px)`;
  };
  const onPullEnd = () => {
    const p = pull.current;
    pull.current = null;
    if (!p || !sheet.current) return;
    sheet.current.style.transition = 'transform 0.2s ease-out';
    sheet.current.style.transform = '';
    if (p.dy > 110) onClose();
  };

  if (!open) return null;
  return (
    <div className="sheet-backdrop" ref={backdrop} onClick={onClose}>
      <div ref={sheet} className={`sheet ${className}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grab" onPointerDown={onPullStart} onPointerMove={onPullMove} onPointerUp={onPullEnd} onPointerCancel={onPullEnd}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div>
            {kicker && <p className="kicker">{kicker}</p>}
            <h2 className="title">{title}</h2>
            {subtitle && <p className="muted small">{subtitle}</p>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-footer">{footer}</div>}
      </div>
    </div>
  );
}
