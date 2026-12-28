import { useEffect, useState } from 'react';

// Rutas con almohadilla (#/inicio, #/herramientas/dpmo, …) para que la
// app funcione dentro de la subcarpeta de GitHub Pages (decisión en ESTADO.md).

export const HOME = '/inicio';

export function currentPath(): string {
  const h = window.location.hash.replace(/^#/, '');
  return h.startsWith('/') ? h : HOME;
}

export function navigate(path: string): void {
  if (currentPath() !== path) window.location.hash = path;
  window.scrollTo({ top: 0 });
}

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
export const REST = 'resto';
/** «¿Qué necesitas?» (con grupo, sus herramientas) o, dentro de un proyecto, «Herramientas» (con `REST`, el resto). */
export const needsPath = (projectId: string | null = null, group?: string) => `${inProject(projectId)}/necesito${group ? `/${group}` : ''}`;
/** La herramienta abierta, suelta o dentro de un proyecto. */
export const toolPath = (toolId: string, projectId: string | null = null) => (projectId ? `${inProject(projectId)}/usar/${toolId}` : `/herramientas/${toolId}`);

// Desde dónde se abrió la presentación de una herramienta, para que su flecha
// vuelva allí (un proyecto, Ayuda…). Sin origen, vuelve a su grupo.
let origin: string | null = null;
export const introOrigin = () => origin;
export const clearIntroOrigin = () => {
  origin = null;
};
export function openIntro(path: string): void {
  origin = currentPath();
  navigate(path);
}

export function useRoute(): string[] {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onChange = () => setPath(currentPath());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path.split('/').filter(Boolean);
}
