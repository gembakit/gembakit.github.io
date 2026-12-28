import { beforeEach, describe, expect, test } from 'vitest';
import { waitFor } from '@testing-library/react';
import { introPath, TOOLS } from '../tools/registry';
import { isAbove, parentPath, parents, sameScreen } from './hierarchy';
import { currentPath, goUp, HOME, navigate, needsPath, replacePath, REST, toolPath } from './router';

const trail = () => (window.history.state as { trail: string[] }).trail;
/** Espera a que el navegador termine de retroceder. */
const at = (path: string) =>
  waitFor(() => {
    expect(window.location.hash).toBe(`#${path}`);
    expect(trail()[trail().length - 1]).toBe(path);
    expect(currentPath()).toBe(path);
  });
const phoneBack = () => window.history.back();
const P = '/proyectos/p1';

describe('volver sigue el orden de las pantallas, no el de los toques', () => {
  beforeEach(async () => {
    navigate(HOME);
    await at(HOME);
    expect(trail()).toEqual([HOME]);
  });

  test.each([
    ['la flecha', goUp],
    ['el Atrás del teléfono', phoneBack],
  ])('Inicio › proyecto › herramienta, y de vuelta con %s', async (_, back) => {
    for (const path of [P, needsPath('p1'), introPath('pareto', 'p1'), toolPath('pareto', 'p1')]) navigate(path);
    await at(toolPath('pareto', 'p1'));
    back();
    await at(P);
    back();
    await at(HOME);
    expect(trail()).toEqual([HOME]);
  });

  test('de la presentación se vuelve a la lista, en la pestaña en que se estaba', async () => {
    navigate(P);
    navigate(needsPath('p1'));
    replacePath(needsPath('p1', REST));
    navigate(introPath('oee', 'p1'));
    phoneBack();
    await at(needsPath('p1', REST));
    phoneBack();
    await at(P);
  });

  test('entrar y salir muchas veces no alarga el camino', async () => {
    for (let i = 0; i < 5; i++) {
      navigate(P);
      navigate(`${P}/m/${i}`);
      navigate(P);
      await at(P);
      expect(trail()).toEqual([HOME, P]);
      navigate(`${P}/editar`);
      goUp();
      await at(P);
      navigate(HOME);
      await at(HOME);
    }
    expect(trail()).toEqual([HOME]);
  });

  test('una herramienta suelta vuelve a su grupo; desde Ayuda, a Ayuda', async () => {
    for (const path of ['/necesito', needsPath(null, 'problema'), introPath('pareto'), toolPath('pareto')]) navigate(path);
    phoneBack();
    await at(trail().find((x) => x.startsWith('/necesito/'))!);
    navigate(HOME);
    await at(HOME);
    for (const path of ['/ayuda', introPath('pareto'), toolPath('pareto')]) navigate(path);
    phoneBack();
    await at('/ayuda');
    phoneBack();
    await at(HOME);
  });

  test('de crear un proyecto se pasa al proyecto, y volver lleva a Inicio', async () => {
    navigate('/proyectos/nuevo/kaizen');
    navigate(P);
    await at(P);
    phoneBack();
    await at(HOME);
  });

  test('una dirección escrita a mano entra con sus pantallas de encima', async () => {
    window.location.hash = toolPath('oee', 'p1');
    await waitFor(() => expect(trail()).toEqual([HOME, P, toolPath('oee', 'p1')]));
  });

  // Con el Atrás del teléfono solo se puede comprobar en un navegador de verdad: jsdom cruza los dos retrocesos.
  test('dos toques muy seguidos en la flecha suben dos niveles', async () => {
    for (const path of [P, needsPath('p1'), introPath('pareto', 'p1'), toolPath('pareto', 'p1')]) navigate(path);
    goUp();
    goUp();
    await at(HOME);
    await at(HOME);
    expect(trail()).toEqual([HOME]);
  });

  test('si el navegador tiene menos historial del esperado, la app no se queda parada', async () => {
    window.history.replaceState({ trail: [HOME, ...Array.from({ length: 60 }, (_, i) => `/x/${i}`), P, `${P}/m/x`] }, '', `#${P}/m/x`);
    window.dispatchEvent(new PopStateEvent('popstate'));
    navigate(HOME);
    expect(currentPath()).toBe(HOME);
    await at(HOME);
    navigate(P);
    goUp();
    await at(HOME);
  });

  test('todas las pantallas acaban en Inicio', () => {
    const all = ['/ayuda', '/ajustes', '/ajustes/datos', '/ajustes/lineas', '/proyectos/nuevo', P, `${P}/acciones`, `${P}/historial`, `${P}/m/x`, needsPath('p1', REST)];
    for (const tool of TOOLS) all.push(introPath(tool.id), introPath(tool.id, 'p1'), toolPath(tool.id), toolPath(tool.id, 'p1'));
    for (const path of all) expect(parents(path)[0], path).toBe(HOME);
    expect(parentPath(HOME)).toBeNull();
    expect(parentPath(toolPath('oee', 'p1'))).toBe(P);
    expect(sameScreen(P, `${P}/informe`)).toBe(true);
    expect(sameScreen(P, `${P}/editar`)).toBe(false);
    expect(isAbove(P, '/proyectos/p2/editar')).toBe(false);
  });
});
