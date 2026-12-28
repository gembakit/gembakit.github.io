import { useEffect } from 'react';
import { useI18n } from '../../i18n';
import { PageHeader, Screen } from '../../ui/Layout';
import { RowButton } from '../../ui/RowButton';
import { introPath, TOOLS } from '../../tools/registry';
import type { Category } from '../../tools/types';
import { useWorkProject } from '../../projects/live';
import { clearIntroOrigin, navigate, needsPath, workProjectId } from '../router';

/** Un grupo de «¿Qué necesitas?»: sus herramientas, cada una con la pregunta que contesta. */
export function GroupScreen({ group }: { group: Category }) {
  const { t } = useI18n();
  const pid = workProjectId();
  const project = useWorkProject();
  useEffect(clearIntroOrigin, []);
  return (
    <Screen>
      <PageHeader over={project ? project.name : t.home.title} title={t.home.groups[group].name} onBack={() => navigate(needsPath(pid))} backLabel={t.common.back} />
      <ul className="flex flex-col gap-2.5">
        {TOOLS.filter((x) => x.category === group).map((x) => (
          <li key={x.id}>
            <RowButton title={t.home.tools[x.id]!.question} sub={x.text(t).name} onClick={() => navigate(introPath(x.id, pid))} />
          </li>
        ))}
      </ul>
    </Screen>
  );
}
