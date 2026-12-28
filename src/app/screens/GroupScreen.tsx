import { useEffect } from 'react';
import { useI18n } from '../../i18n';
import { BackBar, Screen, Title } from '../../ui/Layout';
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
      <BackBar text={project ? project.name : t.home.title} onBack={() => navigate(needsPath(pid))} backLabel={t.common.back} />
      <Title>{t.home.groups[group].name}</Title>
      <ul className="flex flex-col border-t border-line">
        {TOOLS.filter((x) => x.category === group).map((x) => (
          <li key={x.id}>
            <RowButton title={t.home.tools[x.id]!.question} sub={x.text(t).name} onClick={() => navigate(introPath(x.id, pid))} />
          </li>
        ))}
      </ul>
    </Screen>
  );
}
