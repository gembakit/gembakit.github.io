import type { Project, ProjectType } from '../data/db';
import { TINTS } from '../ui/theme/themes';

// Portadas de los proyectos: una foto real de dominio público por tipo, tratada
// con scripts/covers.py (allí están las fuentes y licencias), y su color. Van en la copia sin conexión.

export type CoverId = ProjectType | 'nuevo';
const coverUrl = (id: CoverId, narrow: boolean) => `${import.meta.env.BASE_URL}covers/${id}${narrow ? '-movil' : ''}.webp`;

/** Color de luz de cada portada (siempre sobre fondo oscuro). */
export const coverAccent = (id: CoverId) => (id === 'nuevo' ? '#E8E8EA' : TINTS[id].dark.accent);

/** La imagen a sangre: vertical en el teléfono, apaisado en pantallas anchas. `flip` lo refleja para que dos proyectos del mismo tipo no se vean iguales. */
export function CoverArt({ id, flip = false, className = '' }: { id: CoverId; flip?: boolean; className?: string }) {
  return (
    <picture>
      <source media="(min-aspect-ratio: 1/1)" srcSet={coverUrl(id, false)} />
      <img src={coverUrl(id, true)} alt="" decoding="async" draggable={false} className={`size-full object-cover object-top ${flip ? 'portrait:[transform:scaleX(-1)]' : ''} ${className}`} />
    </picture>
  );
}

/** La portada en pequeño, para listas. */
export function CoverThumb({ id }: { id: CoverId }) {
  return (
    <span aria-hidden className="size-14 overflow-hidden rounded-[10px] bg-[#070709]">
      <img src={coverUrl(id, true)} alt="" decoding="async" draggable={false} className="size-full object-cover object-[50%_25%]" />
    </span>
  );
}

/** La portada como fondo de un renglón: se ve a la derecha y se apaga hacia el texto. */
export function CoverStrip({ id }: { id: CoverId }) {
  return (
    <span aria-hidden className="absolute inset-0 -z-10 bg-[#101013]">
      <img src={coverUrl(id, false)} alt="" decoding="async" draggable={false} className="size-full object-cover" />
      <span className="absolute inset-0 bg-[linear-gradient(90deg,rgb(12_12_15/0.95)_38%,rgb(12_12_15/0.35))]" />
    </span>
  );
}

// Dos proyectos seguidos del mismo tipo no enseñan la misma imagen: el segundo va
// reflejado, en el Inicio y al abrirlo (lo decide el Inicio, que sabe el orden).
const flipped = new Set<string>();
export const isFlipped = (projectId: string) => flipped.has(projectId);
export function markFlips(projects: Pick<Project, 'id' | 'type'>[]): void {
  flipped.clear();
  const seen: Partial<Record<ProjectType, number>> = {};
  for (const p of projects) if ((seen[p.type] = (seen[p.type] ?? 0) + 1) % 2 === 0) flipped.add(p.id);
}

/** Los puntos de «Notas de resumen»: uno por línea, sin guiones ni viñetas escritas a mano. */
export function summaryLines(p: Pick<Project, 'summary'>): string[] {
  return (p.summary ?? '')
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-–—•*·]\s+)?/, '').trim())
    .filter(Boolean);
}
