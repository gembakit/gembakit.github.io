import { ChevronRight, type LucideIcon } from 'lucide-react';

/** Tarjeta que lleva a otra pantalla: icono (opcional), texto y una línea de apoyo. Toda ella se pulsa. */
export function RowButton({ icon: Icon, title, sub, onClick }: { icon?: LucideIcon; title: string; sub?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press tap grid min-h-20 w-full items-center gap-4 rounded-[14px] p-4 text-left ${Icon ? 'grid-cols-[44px_minmax(0,1fr)_28px]' : 'grid-cols-[minmax(0,1fr)_28px]'}`}
    >
      {Icon && (
        <span aria-hidden className="grid size-11 place-items-center rounded-[11px] bg-soft text-accent-ink">
          <Icon size={23} strokeWidth={1.7} />
        </span>
      )}
      <span className="min-w-0">
        <span className="block font-display text-[19px] leading-tight font-bold tracking-tight">{title}</span>
        {sub && <span className="mt-1 block text-[14.5px] leading-snug text-muted">{sub}</span>}
      </span>
      <span aria-hidden className="grid size-7 place-items-center rounded-full bg-surface-2 text-accent-ink">
        <ChevronRight size={17} strokeWidth={2.2} />
      </span>
    </button>
  );
}
