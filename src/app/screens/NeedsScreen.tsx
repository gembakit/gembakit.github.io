import { useEffect } from 'react';
import { CircleCheckBig, Gauge, GitBranch, SearchCheck, Timer, type LucideIcon } from 'lucide-react';
import { useI18n } from '../../i18n';
import { PageHeader, Screen } from '../../ui/Layout';
import { RowButton } from '../../ui/RowButton';
import { CATEGORIES, type Category } from '../../tools/types';
import { useWorkProject } from '../../projects/live';
import { clearIntroOrigin, navigate, needsPath, workProjectId } from '../router';

const ICONS: Record<Category, LucideIcon> = { datos: Timer, vamos: Gauge, donde: SearchCheck, causa: GitBranch, actuar: CircleCheckBig };

/** «¿Qué necesitas?»: los cinco grupos de herramientas, sueltos (desde el Inicio) o dentro de un proyecto. */
export function NeedsScreen() {
  const { t } = useI18n();
  const pid = workProjectId();
  const project = useWorkProject();
  useEffect(clearIntroOrigin, []);
  return (
    <Screen>
      <PageHeader over={pid ? (project?.name ?? '') : t.nav.home} title={t.home.title} lead={pid ? t.home.savesHere : t.home.savesFree} onBack={() => navigate(pid ? `/proyectos/${pid}` : '/inicio')} backLabel={t.common.back} />
      <ul className="flex flex-col gap-2.5">
        {CATEGORIES.map((c) => (
          <li key={c}>
            <RowButton icon={ICONS[c]} title={t.home.groups[c].name} sub={t.home.groups[c].hint} onClick={() => navigate(needsPath(pid, c))} />
          </li>
        ))}
      </ul>
    </Screen>
  );
}
