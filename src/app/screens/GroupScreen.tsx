import { useEffect } from 'react';
import { useI18n } from '../../i18n';
import { BackBar, Screen, Title } from '../../ui/Layout';
import { RowButton } from '../../ui/RowButton';
import { introPath, TOOLS } from '../../tools/registry';
import type { Category } from '../../tools/types';
import { clearIntroOrigin, navigate } from '../router';

/** Un grupo del Inicio: sus herramientas, cada una con la pregunta que contesta. */
export function GroupScreen({ group }: { group: Category }) {
  const { t } = useI18n();
  useEffect(clearIntroOrigin, []);
  return (
    <Screen>
      <BackBar text={t.nav.home} onBack={() => navigate('/inicio')} backLabel={t.common.back} />
      <Title>{t.home.groups[group].name}</Title>
      <ul className="flex flex-col gap-2.5">
        {TOOLS.filter((x) => x.category === group).map((x) => (
          <li key={x.id}>
            <RowButton title={t.home.tools[x.id]!.question} sub={x.text(t).name} onClick={() => navigate(introPath(x.id))} />
          </li>
        ))}
      </ul>
    </Screen>
  );
}
