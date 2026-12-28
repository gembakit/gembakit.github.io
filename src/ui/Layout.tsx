import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useRoute } from '../app/router';
import { coverAccent, CoverArt, type CoverId } from '../projects/Cover';
import { IconButton, type IconButtonProps } from './Button';
import { useTheme } from './theme/ThemeProvider';

/** Contenedor de pantalla: margen lateral de 16 px como mínimo y ancho cómodo de lectura. */
export function Screen({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div
      className={`screen-in mx-auto flex w-full flex-col gap-4 px-[max(16px,env(safe-area-inset-left))] pt-[max(8px,env(safe-area-inset-top))] pb-6 ${wide ? 'max-w-275' : 'max-w-160'}`}
    >
      {children}
    </div>
  );
}

/**
 * Cabecera con portada, igual en toda la app: el dibujo a sangre del proyecto en
 * el que se está (o el neutro fuera de ellos), siempre en oscuro, que se funde
 * con la pantalla. Así ninguna pantalla parece de otra aplicación.
 */
export function Hero({ cover, flip, tall = false, children }: { cover?: CoverId; flip?: boolean; /** Portada alta, con fases (proyecto y crear proyecto). */ tall?: boolean; children: ReactNode }) {
  const { tint } = useTheme();
  const [section, sub] = useRoute();
  // Al abrir un proyecto directamente, su portada llega un instante después: mientras, fondo liso y no otra portada.
  const id = cover ?? tint ?? (section === 'proyectos' && sub !== 'nuevo' ? null : 'nuevo');
  return (
    <header
      className={`relative -mt-[max(8px,env(safe-area-inset-top))] mb-1 ml-[calc(50%-50vw)] w-screen text-white ${tall ? 'hero-tall' : ''}`}
      style={{ '--cover': coverAccent(id ?? 'nuevo') } as CSSProperties}
    >
      <div aria-hidden className="hero-art absolute inset-x-0 top-0 -z-10 overflow-hidden bg-[#070709]">
        {id && <CoverArt key={id} id={id} flip={flip} className="hero-in" />}
        <div className="hero-veil absolute inset-0" />
      </div>
      <div className="hero-text mx-auto flex max-w-160 flex-col px-[max(16px,env(safe-area-inset-left))] pt-[calc(env(safe-area-inset-top)+12px)] pb-5">{children}</div>
    </header>
  );
}

const glassIcon = 'glass! rounded-full! text-white!';
/** Botón redondo de cristal, para usar sobre una portada. */
export function HeroIcon(props: IconButtonProps) {
  return <IconButton {...props} className={`${glassIcon} ${props.className ?? ''}`} />;
}

/** Cabecera de una pantalla del recorrido: volver, dónde se está en pequeño y el título en grande. */
export function PageHeader({ over, title, lead, onBack, backLabel }: { over: string; title: string; lead?: ReactNode; onBack: () => void; backLabel: string }) {
  return (
    <Hero>
      <div className="flex items-center gap-3">
        <HeroIcon icon={ChevronLeft} label={backLabel} onClick={onBack} />
        <p className="min-w-0 text-[15px] leading-snug text-white/90 wrap-anywhere">{over}</p>
      </div>
      <h1 className="pt-16 font-display text-[34px] leading-[1.05] font-bold tracking-tight text-balance wrap-anywhere short:pt-9">{title}</h1>
      {lead && <p className="pt-2.5 text-[15.5px] leading-relaxed text-white/80">{lead}</p>}
    </Hero>
  );
}

/** Cabecera de pantalla interior: botón de volver, título y subtítulo que nunca se cortan a medias. */
export function DetailHeader({ title, subtitle, onBack, backLabel, right }: { title: string; subtitle?: string; onBack: () => void; backLabel: string; right?: ReactNode }) {
  return (
    <Hero>
      <div className="flex items-center gap-3">
        <HeroIcon icon={ChevronLeft} label={backLabel} onClick={onBack} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[22px] leading-tight font-bold tracking-tight wrap-anywhere">{title}</h1>
          {subtitle && <p className="text-[13.5px] text-white/90 wrap-anywhere">{subtitle}</p>}
        </div>
        {right}
      </div>
    </Hero>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`raised flex min-w-0 flex-col gap-3.5 rounded-[14px] p-4 ${className}`}>{children}</section>;
}

export function Label({ children }: { children: ReactNode }) {
  return <h2 className="text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">{children}</h2>;
}

/** Botón principal fijo al pie, encima de la barra de navegación, al alcance del pulgar. */
export function BottomAction({ children }: { children: ReactNode }) {
  // Avisa al resto de la pantalla (avisos, márgenes) de que hay un botón fijo al pie.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--cta-h', '84px');
    return () => {
      root.style.removeProperty('--cta-h');
    };
  }, []);
  return (
    <>
      <div aria-hidden className="h-21" />
      <div className="fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-bg from-75% to-transparent px-[max(16px,env(safe-area-inset-left))] pt-6 pb-[calc(var(--nav-h)+2px)]">
        <div className="mx-auto max-w-160">{children}</div>
      </div>
    </>
  );
}
