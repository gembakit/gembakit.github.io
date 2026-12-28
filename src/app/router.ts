import { useSyncExternalStore } from 'react';
import { HOME, isAbove, parentPath, parents, REST, sameScreen } from './hierarchy';

// Rutas con almohadilla (#/inicio, #/herramientas/dpmo, …) para que la
// app funcione dentro de la subcarpeta de GitHub Pages (decisión en ESTADO.md).
//
// Volver es subir de nivel (hierarchy.ts), no deshacer el último toque: la
// flecha de cada pantalla y el Atrás del teléfono hacen lo mismo. Para eso, cada
// entrada del historial del navegador guarda su camino desde Inicio (`trail`):
// - Ir a una pantalla que ya está en el camino retrocede hasta ella; no apila otra.
// - Al volver se salta lo que no está por encima (de una herramienta de un
//   proyecto, al proyecto). En Inicio no queda nada debajo: Atrás sale de la app.
// Solo se apila al tocar algo: Chrome se salta al volver lo que una página
// añade sin que el usuario la haya tocado.

export { HOME };

interface Entry {
  trail: string[];
}
const trailOf = (state: unknown): string[] | null => (state as Entry | null)?.trail ?? null;
const hashPath = () => {
  const h = window.location.hash.replace(/^#/, '');
  return h.startsWith('/') ? h : HOME;
};
const put = (how: 'pushState' | 'replaceState', trail: string[]) => {
  window.history[how]({ trail } satisfies Entry, '', `#${trail[trail.length - 1]}`);
  known = trail;
};

/** Camino de la pantalla actual, desde Inicio. */
let known: string[] = [HOME];
/** Pantalla pedida mientras el navegador retrocede hasta ella: ya se enseña. */
let target: string | null = null;
/** La pantalla pedida es nueva: al terminar de retroceder se apila encima. */
let fresh = false;
/** Volviendo a la primera entrada, al estrenar los caminos (`start`). */
let rewinding = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());
const lastOf = (trail: string[]) => trail[trail.length - 1]!;

export function currentPath(): string {
  return target ?? hashPath();
}

// Altura a la que se dejó cada pantalla, para volver al mismo sitio.
const heights = new Map<string, number>();
let restoring = 0;
/** Lleva a la altura `y` en cuanto la pantalla tenga ese alto (sus datos llegan un instante después). */
function scrollBack(y: number): void {
  cancelAnimationFrame(restoring);
  window.scrollTo({ top: 0 });
  if (!y) return;
  const limit = performance.now() + 800;
  const attempt = () => {
    if (document.documentElement.scrollHeight - window.innerHeight >= y) window.scrollTo({ top: y });
    else if (performance.now() < limit) restoring = requestAnimationFrame(attempt);
  };
  restoring = requestAnimationFrame(attempt);
}

let waiting = 0;
/** Pide un retroceso. El navegador lo ignora si no tiene tantas entradas: entonces la pantalla pedida ocupa la actual. */
function rewindTo(path: string, go: () => void): void {
  target = path;
  fresh = false;
  clearTimeout(waiting);
  waiting = window.setTimeout(() => {
    const wanted = target;
    target = null;
    if (wanted !== null) put('replaceState', [wanted]);
  }, 1500);
  go();
}

/** Retrocede hasta la pantalla número `at` del camino y enseña `path` en ella. */
function backTo(at: number, path: string): void {
  const steps = at - (known.length - 1);
  if (steps < 0) rewindTo(path, () => window.history.go(steps));
  else if (known[at] !== path) put('replaceState', [...known.slice(0, at), path]);
  notify();
  scrollBack(heights.get(path) ?? 0);
}

/** Va a una pantalla. Si ya está en el camino, vuelve a ella. */
export function navigate(path: string): void {
  if (target !== null) {
    // Aún se está retrocediendo: al llegar se irá a la última pedida.
    target = path;
    fresh = true;
    notify();
    return scrollBack(0);
  }
  if (path === hashPath()) return scrollBack(0);
  const at = known.findIndex((x) => sameScreen(x, path));
  if (at >= 0) return backTo(at, path);
  heights.set(lastOf(known), window.scrollY);
  heights.delete(path);
  put('pushState', [...known, path]);
  notify();
  scrollBack(0);
}

/** Cambia la pantalla actual por otra del mismo nivel (una pestaña): volver no pasa por la anterior. */
export function replacePath(path: string): void {
  put('replaceState', [...known.slice(0, -1), path]);
  notify();
}

/** Pantalla del camino que queda por encima de la última. */
const upperIndex = (trail: string[]) => {
  const from = lastOf(trail);
  for (let i = trail.length - 2; i > 0; i--) if (isAbove(trail[i]!, from)) return i;
  return 0;
};

/** Sube un nivel. Lo mismo que el Atrás del teléfono. */
export function goUp(): void {
  if (target !== null) {
    // Dos toques seguidos: uno más arriba de la pantalla a la que se está volviendo.
    target = parentPath(target) ?? HOME;
    return notify();
  }
  if (known.length < 2) {
    // Sin nada debajo en el historial: la de encima ocupa su sitio.
    const up = parentPath(currentPath());
    if (up) replacePath(up);
    return;
  }
  const at = upperIndex(known);
  backTo(at, known[at]!);
}

/** Da camino a una entrada que no lo tiene (recién abierta o escrita a mano): `below` y las de encima que falten. */
function adopt(path: string, below: string[]): void {
  const missing = parents(path).filter((x) => !below.some((b) => sameScreen(b, x)));
  [...missing, path].forEach((x, i) => put(i ? 'pushState' : 'replaceState', [...(i ? known : below), x]));
}

/** El navegador ha cambiado de entrada: el usuario ha vuelto atrás, o ha terminado un retroceso de la app. */
function onPop(): void {
  const trail = trailOf(window.history.state);
  const wanted = target;
  target = null;
  clearTimeout(waiting);
  if (!trail) {
    if (rewinding && wanted !== null) adopt(wanted, []);
    else adopt(hashPath(), known);
    rewinding = false;
    return notify();
  }
  const before = known;
  known = trail;
  if (wanted !== null) {
    if (wanted !== lastOf(trail)) {
      const at = trail.findIndex((x) => sameScreen(x, wanted));
      if (at >= 0) {
        // Otro Atrás del teléfono se ha cruzado con el retroceso de la app: se deja que terminen los dos.
        target = wanted;
        waiting = window.setTimeout(() => {
          target = null;
          backTo(at, wanted);
        }, 120);
        return;
      }
      if (fresh) put('pushState', [...trail, wanted]);
    }
    return notify();
  }
  if (trail.length === before.length - 1) {
    const at = upperIndex(before);
    if (at < trail.length - 1) return backTo(at, trail[at]!);
  }
  notify();
  scrollBack(heights.get(lastOf(trail)) ?? 0);
}

interface NavigationApi {
  currentEntry: { index: number } | null;
  entries: () => { key: string }[];
  traverseTo: (key: string) => { finished: Promise<unknown> };
}

function start(): void {
  window.history.scrollRestoration = 'manual';
  window.addEventListener('popstate', onPop);
  // Hay navegadores que, al escribir una dirección, solo avisan así.
  window.addEventListener('hashchange', () => {
    if (!trailOf(window.history.state)) onPop();
  });
  const trail = trailOf(window.history.state);
  if (trail) {
    known = trail;
    return;
  }
  const path = hashPath();
  // Al actualizar desde una versión sin camino queda debajo todo lo visitado: se empieza desde la primera entrada.
  const nav = (window as { navigation?: NavigationApi }).navigation;
  if (nav?.currentEntry && nav.currentEntry.index > 0) {
    rewinding = true;
    fresh = true;
    target = path;
    nav.traverseTo(nav.entries()[0]!.key).finished.catch(() => {
      if (!rewinding) return;
      rewinding = false;
      target = null;
      adopt(path, []);
    });
  } else adopt(path, []);
}
start();

/**
 * Proyecto dentro del que se está eligiendo o usando una herramienta. Va en la
 * dirección (#/proyectos/<id>/necesito…, #/proyectos/<id>/usar/<herramienta>):
 * así lo que se guarde va a ese proyecto aunque la app se cierre y se reabra.
 */
export function workProjectId(path = currentPath()): string | null {
  return /^\/proyectos\/([^/]+)\/(?:necesito|usar)(?:\/|$)/.exec(path)?.[1] ?? null;
}

const inProject = (projectId: string | null) => (projectId ? `/proyectos/${projectId}` : '');
/** En «Herramientas» de un proyecto, la pestaña con las que no son las sugeridas para su tipo. */
export { REST };
/** «¿Qué necesitas?» (con grupo, sus herramientas) o, dentro de un proyecto, «Herramientas» (con `REST`, el resto). */
export const needsPath = (projectId: string | null = null, group?: string) => `${inProject(projectId)}/necesito${group ? `/${group}` : ''}`;
/** La herramienta abierta, suelta o dentro de un proyecto. */
export const toolPath = (toolId: string, projectId: string | null = null) => (projectId ? `${inProject(projectId)}/usar/${toolId}` : `/herramientas/${toolId}`);

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

export function useRoute(): string[] {
  return useSyncExternalStore(subscribe, currentPath).split('/').filter(Boolean);
}
