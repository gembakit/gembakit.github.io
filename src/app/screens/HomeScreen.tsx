import { useEffect } from 'react';
import { ArrowRight, CircleCheckBig, Gauge, GitBranch, SearchCheck, Timer, type LucideIcon } from 'lucide-react';
import { useI18n, type Messages } from '../../i18n';
import { db } from '../../data/db';
import { BigHeader, Screen } from '../../ui/Layout';
import { RowButton } from '../../ui/RowButton';
import { CATEGORIES, type Category } from '../../tools/types';
import { useLive } from '../../projects/live';
import { activeProject, nextStep, type NextStep } from '../../projects/nextStep';
import { listProjects, normalizeAction, rememberProject } from '../../projects/store';
import { clearIntroOrigin, navigate, openIntro } from '../router';

const ICONS: Record<Category, LucideIcon> = { datos: Timer, vamos: Gauge, donde: SearchCheck, causa: GitBranch, actuar: CircleCheckBig };

function stepText(s: NextStep, t: Messages): string {
  const x = t.home.steps;
  if (s.kind === 'overdue') return x.overdue(s.count);
  if (s.kind === 'nextPhase') return x.nextPhase(t.projects.phases[s.phase] ?? s.phase);
  return x[s.kind];
}

/** Lo siguiente del proyecto en el que se está trabajando. Sin proyectos, no sale. */
function YourTurn() {
  const { t } = useI18n();
  const turn = useLive(async () => {
    const projects = await listProjects();
    const measurements = await db.analyses.where('deleted').equals(0).toArray();
    const actions = (await db.actions.where('deleted').equals(0).toArray()).map(normalizeAction);
    const project = activeProject(projects, measurements, actions);
    if (!project) return null;
    const own = <T extends { projectId: string }>(list: T[]) => list.filter((x) => x.projectId === project.id);
    return { project, step: nextStep(project, own(measurements), own(actions)) };
  }, []);
  if (!turn) return null;
  const go = async () => {
    await rememberProject(turn.project.id);
    openIntro(turn.step.path);
  };
  return (
    <button type="button" onClick={() => void go()} className="press btn-primary grid w-full grid-cols-[minmax(0,1fr)_22px] items-center gap-3 rounded-[22px] px-4.5 py-4 text-left text-on-accent">
      <span className="min-w-0">
        <span className="line-clamp-2 text-[14px] leading-snug wrap-anywhere">{t.home.yourTurn(turn.project.name)}</span>
        <span className="mt-1 block font-display text-[21px] leading-tight font-bold">{stepText(turn.step, t)}</span>
      </span>
      <ArrowRight aria-hidden size={22} />
    </button>
  );
}

/** Inicio: «¿Qué necesitas?», con lo siguiente del proyecto y los cinco grupos de herramientas. */
export function HomeScreen() {
  const { t } = useI18n();
  useEffect(clearIntroOrigin, []);
  return (
    <Screen>
      <BigHeader title={t.home.title} />
      <YourTurn />
      <ul className="flex flex-col gap-2.5">
        {CATEGORIES.map((c) => (
          <li key={c}>
            <RowButton icon={ICONS[c]} title={t.home.groups[c].name} sub={t.home.groups[c].hint} onClick={() => navigate(`/inicio/${c}`)} />
          </li>
        ))}
      </ul>
    </Screen>
  );
}
