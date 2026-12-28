import type { Action, Analysis, Project } from '../data/db';
import { needsPath } from '../app/router';
import { introPath } from '../tools/registry';
import { PHASES } from './model';
import { phaseChecks, type Check } from './phaseGuide';
import { actionDue } from './store';

// Tarjeta «Te toca» del proyecto: de todo lo que le falta a un proyecto, lo
// siguiente que conviene hacer y la pantalla donde se hace.

export type NextStep =
  | { kind: Check | 'report' | 'measure'; path: string }
  | { kind: 'overdue'; count: number; path: string }
  | { kind: 'nextPhase'; phase: string; path: string };

/** Los proyectos, primero el último en el que se tocó algo (también una medición o una acción). */
export function byActivity(projects: Project[], measurements: Analysis[], actions: Action[]): Project[] {
  const at = new Map(projects.map((p) => [p.id, p.updatedAt]));
  for (const x of [...measurements, ...actions]) if (at.has(x.projectId)) at.set(x.projectId, Math.max(at.get(x.projectId)!, x.updatedAt));
  return [...projects].sort((a, b) => at.get(b.id)! - at.get(a.id)!);
}

export function nextStep(project: Project, measurements: Analysis[], actions: Action[], now = Date.now()): NextStep {
  const home = `/proyectos/${project.id}`;
  const { overdue } = actionDue(actions, now);
  if (overdue > 0) return { kind: 'overdue', count: overdue, path: `${home}/acciones` };

  const phases = PHASES[project.type];
  if (phases.length === 0) return { kind: 'measure', path: needsPath(project.id, 'datos') };

  const missing = phaseChecks(project, project.phase, measurements, actions).find((c) => !c.done);
  if (missing) {
    const paths: Record<Check, string> = {
      goal: `${home}/editar`,
      baseline: needsPath(project.id, 'datos'),
      rootCause: introPath('porques', project.id),
      a3: introPath('a3', project.id),
      actions: `${home}/acciones`,
      actionsDone: `${home}/acciones`,
      control: introPath('plancontrol', project.id),
      audit: introPath('auditoria5s', project.id),
      event: introPath('kaizen', project.id),
    };
    return { kind: missing.check, path: paths[missing.check] };
  }
  const next = phases[phases.indexOf(project.phase) + 1];
  return next ? { kind: 'nextPhase', phase: next, path: home } : { kind: 'report', path: `${home}/informe` };
}
