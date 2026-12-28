import { describe, expect, test } from 'vitest';
import type { Action, Analysis, Project, ProjectType } from '../data/db';
import { MESSAGES } from '../i18n';
import { CATEGORIES } from '../tools/types';
import { introPath, TOOLS } from '../tools/registry';
import { needsPath, toolPath, workProjectId } from '../app/router';
import { summaryLines } from './Cover';
import { PHASES, PROJECT_TYPES } from './model';
import { byActivity, nextStep } from './nextStep';

const NOW = new Date(2026, 11, 28, 10).getTime();
const project = (type: ProjectType, phase: string, goal = 'Meta') => ({ id: 'p1', type, phase, goal, updatedAt: 1 }) as Project;
const m = (toolId: string, phase = '') => ({ projectId: 'p1', toolId, phase, updatedAt: 1 }) as Analysis;
const a = (status: Action['status'], due: number | null = null) => ({ projectId: 'p1', status, due, updatedAt: 1 }) as Action;

describe('«Te toca»', () => {
  test('sigue un DMAIC de principio a fin', () => {
    const at = (phase: string, ms: Analysis[] = [], as: Action[] = [], goal?: string) => nextStep(project('dmaic', phase, goal), ms, as, NOW);
    expect(at('definir', [], [], '')).toEqual({ kind: 'goal', path: '/proyectos/p1/editar' });
    expect(at('definir')).toEqual({ kind: 'nextPhase', phase: 'medir', path: '/proyectos/p1' });
    expect(at('medir')).toEqual({ kind: 'baseline', path: '/proyectos/p1/necesito/datos' });
    expect(at('analizar')).toEqual({ kind: 'rootCause', path: '/proyectos/p1/necesito/causa/porques' });
    expect(at('mejorar')).toEqual({ kind: 'actions', path: '/proyectos/p1/acciones' });
    expect(at('mejorar', [], [a('open')])).toEqual({ kind: 'actionsDone', path: '/proyectos/p1/acciones' });
    expect(at('controlar')).toEqual({ kind: 'control', path: '/proyectos/p1/necesito/actuar/plancontrol' });
    expect(at('controlar', [m('plancontrol')])).toEqual({ kind: 'report', path: '/proyectos/p1/informe' });
  });

  test('las acciones vencidas van antes que todo; las hechas o de hoy no cuentan', () => {
    const yesterday = new Date(2026, 11, 27).getTime();
    const today = new Date(2026, 11, 28).getTime();
    expect(nextStep(project('dmaic', 'definir', ''), [], [a('open', yesterday), a('open', yesterday)], NOW)).toEqual({ kind: 'overdue', count: 2, path: '/proyectos/p1/acciones' });
    expect(nextStep(project('dmaic', 'definir', ''), [], [a('done', yesterday), a('open', today)], NOW).kind).toBe('goal');
  });

  test('cada fase de cada tipo da un paso con texto en los dos idiomas', () => {
    for (const type of PROJECT_TYPES)
      for (const phase of PHASES[type].length ? PHASES[type] : ['']) {
        const s = nextStep(project(type, phase, ''), [], [], NOW);
        for (const t of [MESSAGES.es, MESSAGES.en]) expect(t.home.steps[s.kind], `${type}/${phase}`).toBeTruthy();
      }
    expect(nextStep(project('seguimiento', ''), [], [], NOW)).toEqual({ kind: 'measure', path: '/proyectos/p1/necesito/datos' });
  });

  test('en el Inicio va primero el último proyecto en el que se tocó algo, también una medición o una acción', () => {
    const p1 = { ...project('dmaic', 'medir'), id: 'p1', updatedAt: 10 };
    const p2 = { ...project('dmaic', 'medir'), id: 'p2', updatedAt: 20 };
    expect(byActivity([p1, p2], [], [])[0]!.id).toBe('p2');
    expect(byActivity([p1, p2], [{ ...m('oee'), updatedAt: 30 }], [])[0]!.id).toBe('p1');
    expect(byActivity([p1, p2], [], [{ ...a('open'), projectId: 'borrado', updatedAt: 99 }])[0]!.id).toBe('p2');
    expect(byActivity([], [], [])).toEqual([]);
  });
});

describe('Inicio', () => {
  test('cada herramienta tiene su presentación completa en los dos idiomas y ninguna sobra', () => {
    for (const t of [MESSAGES.es, MESSAGES.en]) {
      expect(Object.keys(t.home.tools).sort()).toEqual(TOOLS.map((x) => x.id).sort());
      for (const x of Object.values(t.home.tools)) {
        expect(x.question).toMatch(/\?$/);
        expect(x.needs.length).toBeGreaterThan(0);
        expect(x.purpose && x.answer).toBeTruthy();
      }
    }
  });

  test('ningún grupo pasa de seis herramientas, y la ruta lleva a su grupo', () => {
    for (const c of CATEGORIES) {
      const n = TOOLS.filter((x) => x.category === c).length;
      expect(n, c).toBeGreaterThan(0);
      expect(n, c).toBeLessThanOrEqual(6);
    }
    expect(introPath('oee')).toBe('/necesito/vamos/oee');
    expect(introPath('oee', 'p1')).toBe('/proyectos/p1/necesito/vamos/oee');
    expect(introPath('no-existe')).toBe('/necesito');
  });

  test('la dirección dice si se está trabajando dentro de un proyecto', () => {
    expect(workProjectId(introPath('oee', 'p1'))).toBe('p1');
    expect(workProjectId(needsPath('p1'))).toBe('p1');
    expect(workProjectId(toolPath('oee', 'p1'))).toBe('p1');
    for (const path of ['/inicio', needsPath(), introPath('oee'), toolPath('oee'), '/proyectos/p1', '/proyectos/p1/m/x']) expect(workProjectId(path), path).toBeNull();
  });

  test('las notas de resumen salen una por renglón, sin guiones ni renglones vacíos', () => {
    expect(summaryLines({ summary: '- Rechazo: 8 %\n\n  • Meta: 4 %\n-5 °C en cámara' })).toEqual(['Rechazo: 8 %', 'Meta: 4 %', '-5 °C en cámara']);
    expect(summaryLines({})).toEqual([]);
  });
});
