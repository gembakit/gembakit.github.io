import { useI18n } from '../../i18n';
import { PageHeader, Screen } from '../../ui/Layout';
import { RowButton } from '../../ui/RowButton';
import { introPath, TOOLS } from '../../tools/registry';
import type { Category } from '../../tools/types';
import { goUp, navigate } from '../router';

/** Un grupo de «¿Qué necesitas?»: sus herramientas, cada una con la pregunta que contesta. */
export function GroupScreen({ group }: { group: Category }) {
  const { t } = useI18n();
  return (
    <Screen>
      <PageHeader over={t.home.title} title={t.home.groups[group].name} onBack={goUp} backLabel={t.common.back} />
      <ul className="flex flex-col gap-2.5">
        {TOOLS.filter((x) => x.category === group).map((x) => (
          <li key={x.id}>
            <RowButton icon={x.icon} title={t.home.tools[x.id]!.question} sub={x.text(t).name} onClick={() => navigate(introPath(x.id))} />
          </li>
        ))}
      </ul>
    </Screen>
  );
}
