import { ArrowRight, type LucideIcon } from 'lucide-react';

/** Renglón grande que lleva a otra pantalla: icono (opcional), texto, una línea de apoyo y una raya fina debajo. */
export function RowButton({ icon: Icon, title, sub, onClick }: { icon?: LucideIcon; title: string; sub?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press grid min-h-20 w-full items-center gap-4 border-b border-line py-4 text-left ${Icon ? 'grid-cols-[28px_minmax(0,1fr)_20px]' : 'grid-cols-[minmax(0,1fr)_20px]'}`}
    >
      {Icon && <Icon aria-hidden size={26} strokeWidth={1.6} className="text-accent-ink" />}
      <span className="min-w-0">
        <span className="block font-display text-[20px] leading-tight font-bold tracking-tight">{title}</span>
        {sub && <span className="mt-1 block text-[14.5px] leading-snug text-muted">{sub}</span>}
      </span>
      <ArrowRight aria-hidden size={20} className="text-accent-ink" />
    </button>
  );
}
