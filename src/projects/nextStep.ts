import type { Action, Analysis, Project } from '../data/db';
import { introPath } from '../tools/registry';
import { PHASES } from './model';
import { phaseChecks, type Check } from './phaseGuide';
import { actionDue } from './store';

// Tarjeta «Te toca» del Inicio: de todo lo que le falta a un proyecto, lo
// siguiente que conviene hacer y la pantalla donde se hace.

export type NextStep =
  | { kind: Check | 'report' | 'measure'; path: string }
  | { kind: 'overdue'; count: number; path: string }
  | { kind: 'nextPhase'; phase: string; path: string };

/** El proyecto con el que se está trabajando: el último en el que se tocó algo. */
export function activeProject(projects: Project[], measurements: Analysis[], actions: Action[]): Project | undefined {
  const at = new Map(projects.map((p) => [p.id, p.updatedAt]));
  for (const x of [...measurements, ...actions]) if (at.has(x.projectId)) at.set(x.projectId, Math.max(at.get(x.projectId)!, x.updatedAt));
  return [...projects].sort((a, b) => at.get(b.id)! - at.get(a.id)!)[0];
}

export function nextStep(project: Project, measurements: Analysis[], actions: Action[], now = Date.now()): NextStep {
  const home = `/proyectos/${project.id}`;
  const { overdue } = actionDue(actions, now);
  if (overdue > 0) return { kind: 'overdue', count: overdue, path: `${home}/acciones` };

  const phases = PHASES[project.type];
  if (phases.length === 0) return { kind: 'measure', path: '/inicio/datos' };

  const missing = phaseChecks(project, project.phase, measurements, actions).find((c) => !c.done);
  if (missing) {
    const paths: Record<Check, string> = {
      goal: `${home}/editar`,
      baseline: '/inicio/datos',
      rootCause: introPath('porques'),
      a3: introPath('a3'),
      actions: `${home}/acciones`,
      actionsDone: `${home}/acciones`,
      control: introPath('plancontrol'),
      audit: introPath('auditoria5s'),
      event: introPath('kaizen'),
    };
    return { kind: missing.check, path: paths[missing.check] };
  }
  const next = phases[phases.indexOf(project.phase) + 1];
  return next ? { kind: 'nextPhase', phase: next, path: home } : { kind: 'report', path: `${home}/informe` };
}
