import { ChevronRight, type LucideIcon } from 'lucide-react';

/**
 * Fila grande que lleva a otra pantalla: icono (opcional), texto y una línea de
 * apoyo. En pantallas muy estrechas, con icono, la línea de apoyo se quita.
 */
export function RowButton({ icon: Icon, title, sub, onClick }: { icon?: LucideIcon; title: string; sub?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press raised grid min-h-17 w-full items-center gap-3.5 rounded-[19px] px-3.5 py-2.5 text-left ${Icon ? 'grid-cols-[46px_minmax(0,1fr)_20px] max-[345px]:grid-cols-[40px_minmax(0,1fr)_16px] max-[345px]:gap-2.5' : 'grid-cols-[minmax(0,1fr)_20px]'}`}
    >
      {Icon && (
        <span className="grid size-[46px] place-items-center rounded-[14px] bg-soft text-accent-ink max-[345px]:size-10">
          <Icon aria-hidden size={23} strokeWidth={1.8} />
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-[17px] leading-tight font-semibold max-[345px]:text-[16px]">{title}</span>
        {sub && <span className={`mt-0.5 block text-[14px] leading-snug text-muted ${Icon ? 'max-[345px]:hidden' : ''}`}>{sub}</span>}
      </span>
      <ChevronRight aria-hidden size={20} className="text-muted" />
    </button>
  );
}
