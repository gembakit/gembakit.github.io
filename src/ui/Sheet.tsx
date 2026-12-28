import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useI18n } from '../i18n';

// Chrome avisa así del Atrás del teléfono (y de Escape) mientras hay algo abierto encima de la pantalla.
type Watcher = { onclose: (() => void) | null; destroy: () => void };
const CloseWatcher = () => (window as { CloseWatcher?: new () => Watcher }).CloseWatcher;

/** Hoja inferior modal: se abre desde abajo, se cierra con la X, tocando fuera, con Escape o con el Atrás del teléfono. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { t } = useI18n();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const Native = CloseWatcher();
    const watcher = Native ? new Native() : null;
    if (watcher) watcher.onclose = onClose;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !watcher && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      watcher?.destroy();
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
      <div className="absolute inset-0 bg-[rgb(20_14_8/0.45)]" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="sheet-panel relative flex max-h-[88dvh] w-full max-w-[560px] flex-col gap-4 overflow-y-auto rounded-t-[20px] px-[max(18px,env(safe-area-inset-left))] pt-3 pb-[max(20px,env(safe-area-inset-bottom))] md:rounded-[20px] outline-none"
      >
        <div className="mx-auto h-[5px] w-[42px] shrink-0 rounded-full bg-line md:hidden" aria-hidden />
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="font-display text-[22px] font-bold leading-tight tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="press raised-sm -mt-1 grid size-12 shrink-0 place-items-center rounded-[10px]"
          >
            <X aria-hidden size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
