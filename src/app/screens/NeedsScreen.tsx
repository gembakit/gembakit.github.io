import { useEffect } from 'react';
import { useI18n } from '../../i18n';
import { PageHeader, Screen } from '../../ui/Layout';
import { RowButton } from '../../ui/RowButton';
import { GROUP_ICONS } from '../../tools/groupIcons';
import { CATEGORIES } from '../../tools/types';
import { clearIntroOrigin, navigate, needsPath } from '../router';

/** «¿Qué necesitas?», desde el Inicio: los cinco grupos de herramientas. Dentro de un proyecto está `ProjectToolsScreen`. */
export function NeedsScreen() {
  const { t } = useI18n();
  useEffect(clearIntroOrigin, []);
  return (
    <Screen>
      <PageHeader over={t.nav.home} title={t.home.title} lead={t.home.savesFree} onBack={() => navigate('/inicio')} backLabel={t.common.back} />
      <ul className="flex flex-col gap-2.5">
        {CATEGORIES.map((c) => (
          <li key={c}>
            <RowButton icon={GROUP_ICONS[c]} title={t.home.groups[c].name} sub={t.home.groups[c].hint} onClick={() => navigate(needsPath(null, c))} />
          </li>
        ))}
      </ul>
    </Screen>
  );
}
