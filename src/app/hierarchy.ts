// Orden de las pantallas: cuál está por encima de cuál. Volver sigue este orden
// (router.ts), no el de los toques (pedido del dueño el 2026-12-28).

export const HOME = '/inicio';
export const REST = 'resto';
const TABS = ['fases', 'hoja', 'acciones', 'informe'];

/** La pantalla de la que cuelga esta; null en Inicio. */
export function parentPath(path: string): string | null {
  if (path === HOME) return null;
  const [section, id, kind, ...rest] = path.split('/').filter(Boolean);
  if (section === 'necesito') return id ? path.slice(0, path.lastIndexOf('/')) : HOME;
  if (section === 'herramientas') return '/necesito';
  if (section === 'ajustes') return id ? '/ajustes' : '/ayuda';
  if (section !== 'proyectos' || !id || id === 'nuevo' || !kind || TABS.includes(kind)) return HOME;
  // Dentro de un proyecto: de la presentación de una herramienta, a la lista; de lo demás, al proyecto.
  return kind === 'necesito' && rest.length > 1 ? `/proyectos/${id}/necesito` : `/proyectos/${id}`;
}

/** Todas las de encima, empezando por Inicio. */
export function parents(path: string): string[] {
  const up = parentPath(path);
  return up ? [...parents(up), up] : [];
}

/** Sin la pestaña: las de un proyecto, o «Sugeridas» y «Resto», son la misma pantalla. */
const bare = (path: string) => {
  const [section, id, kind, tab] = path.split('/').filter(Boolean);
  if (section !== 'proyectos' || !id || id === 'nuevo') return path;
  if (kind && TABS.includes(kind)) return `/proyectos/${id}`;
  return kind === 'necesito' && tab === REST ? `/proyectos/${id}/necesito` : path;
};
export const sameScreen = (a: string, b: string) => bare(a) === bare(b);

/** ¿Se vuelve a `a` desde `path`? Una herramienta suelta cuelga del grupo o de la Ayuda, según dónde se eligió. */
export function isAbove(a: string, path: string): boolean {
  if (parents(path).some((x) => sameScreen(x, a))) return true;
  if (path.startsWith('/herramientas/')) return a === '/ayuda' || /^\/necesito\/[^/]+$/.test(a);
  return a === '/ayuda' && /^\/necesito\/[^/]+\/[^/]+$/.test(path);
}
