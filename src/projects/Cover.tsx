import type { Project, ProjectType } from '../data/db';
import { TINTS } from '../ui/theme/themes';

// Portadas de los proyectos: un dibujo propio por tipo (scripts/covers.mjs) y
// su color. Van en la copia sin conexión.

export type CoverId = ProjectType | 'nuevo';
const coverUrl = (id: CoverId, narrow: boolean) => `${import.meta.env.BASE_URL}covers/${id}${narrow ? '-movil' : ''}.webp`;

/** Color de luz de cada portada (siempre sobre fondo oscuro). */
export const coverAccent = (id: CoverId) => (id === 'nuevo' ? '#E8E8EA' : TINTS[id].dark.accent);

/** El dibujo a sangre: vertical en el teléfono, apaisado en pantallas anchas. `flip` lo refleja para que dos proyectos del mismo tipo no se vean iguales. */
export function CoverArt({ id, flip = false, className = '' }: { id: CoverId; flip?: boolean; className?: string }) {
  return (
    <picture>
      <source media="(min-aspect-ratio: 1/1)" srcSet={coverUrl(id, false)} />
      <img src={coverUrl(id, true)} alt="" decoding="async" draggable={false} className={`size-full object-cover object-top ${flip ? 'portrait:[transform:scaleX(-1)]' : ''} ${className}`} />
    </picture>
  );
}

/** Los puntos de «Notas de resumen»: uno por línea, sin guiones ni viñetas escritas a mano. */
export function summaryLines(p: Pick<Project, 'summary'>): string[] {
  return (p.summary ?? '')
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-–—•*·]\s+)?/, '').trim())
    .filter(Boolean);
}
