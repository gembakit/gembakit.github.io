import { navigate } from './router';

type WithTransitions = Document & { startViewTransition?: (update: () => Promise<void>) => { finished: Promise<unknown> } };

/**
 * Cambia de pantalla haciendo que la portada crezca o encoja de una a otra
 * (transición propia del navegador, sin librerías). `ready` es lo que tiene que
 * estar ya dibujado en la pantalla de destino. Donde no exista, o si el teléfono
 * pide menos movimiento, cambia sin más.
 */
export function morph(path: string, ready: string): void {
  const doc = document as WithTransitions;
  if (!doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return navigate(path);
  const root = document.documentElement;
  root.classList.add('morphing');
  doc
    .startViewTransition(async () => {
      navigate(path);
      const limit = performance.now() + 400;
      do await new Promise((r) => setTimeout(r, 12));
      while (!document.querySelector(ready) && performance.now() < limit);
    })
    .finished.catch(() => {})
    .finally(() => root.classList.remove('morphing'));
}

export const HERO = '.hero-art';
export const COVER = '.cover-now';
