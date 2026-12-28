import { Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { Screen, DetailHeader } from '../ui/Layout';
import { findTool } from '../tools/registry';
import { CATEGORIES } from '../tools/types';
import { HomeButton } from './Nav';
import { HealthBanner } from './HealthBanner';
import { navigate, REST, useRoute } from './router';
import { HomeScreen, showOnHome } from './screens/HomeScreen';
import { NeedsScreen } from './screens/NeedsScreen';
import { GroupScreen } from './screens/GroupScreen';
import { ProjectToolsScreen } from './screens/ProjectToolsScreen';
import { ToolIntroScreen } from './screens/ToolIntroScreen';
import { HelpScreen } from './screens/HelpScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { DataScreen } from './screens/DataScreen';
import { LinesScreen } from './screens/LinesScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { welcomeDone } from '../google/account';
import { currentAccount } from '../google/session';
import { ProjectFormScreen } from './screens/ProjectFormScreen';
import { ProjectScreen } from './screens/ProjectScreen';
import { PROJECT_TABS, type ProjectTab } from '../projects/ProjectPanels';
import { ProjectHistoryScreen } from './screens/ProjectHistoryScreen';
import { SavedProvider, useLive } from '../projects/live';
import { useAutoSync } from '../projects/useAutoSync';
import { PROJECT_TYPES } from '../projects/model';
import { useTheme } from '../ui/theme/ThemeProvider';
import { useDeviceSync } from '../google/useDeviceSync';
import { getMeasurement, getProject } from '../projects/store';

function ToolRoute({ id }: { id: string }) {
  const { t } = useI18n();
  const tool = findTool(id);
  if (!tool) {
    return (
      <Screen>
        <DetailHeader title={t.tools.noResults(id)} onBack={() => navigate('/inicio')} backLabel={t.common.back} />
      </Screen>
    );
  }
  return (
    <Suspense fallback={null}>
      <tool.Screen />
    </Suspense>
  );
}

/** Una medición guardada: su herramienta, arrancando con sus datos y con el panel de la medición. */
function MeasurementRoute({ projectId, id }: { projectId: string; id: string }) {
  const { t } = useI18n();
  const project = useLive(() => getProject(projectId), [projectId]);
  const analysis = useLive(() => getMeasurement(id), [id]);
  if (project === undefined || analysis === undefined) return null;
  const tool = analysis ? findTool(analysis.toolId) : undefined;
  if (!project || !analysis || !tool || analysis.projectId !== project.id) {
    return (
      <Screen>
        <DetailHeader title={t.measurement.notFound} onBack={() => navigate(project ? `/proyectos/${project.id}` : '/inicio')} backLabel={t.common.back} />
      </Screen>
    );
  }
  return (
    <SavedProvider value={{ project, analysis }}>
      <Suspense fallback={null}>
        <tool.Screen key={analysis.id} />
      </Suspense>
    </SavedProvider>
  );
}

/** Dentro de un proyecto, la app toma el color de su portada y el Inicio se queda en ella. */
function ProjectTint({ id }: { id: string }) {
  const { setTint } = useTheme();
  const type = useLive(() => getProject(id), [id])?.type;
  useEffect(() => showOnHome(id), [id]);
  useLayoutEffect(() => {
    if (type) setTint(type);
  }, [type, setTint]);
  useEffect(() => () => setTint(null), [id, setTint]);
  return null;
}

export function AppShell({ persisted }: { persisted: boolean | null }) {
  const [section = 'inicio', sub, kind, third, fourth] = useRoute();
  useAutoSync();
  useDeviceSync();
  // La bienvenida sale la primera vez que se abre la app sin cuenta conectada, o en #/bienvenida.
  const [firstRun, setFirstRun] = useState(() => !welcomeDone() && !currentAccount());
  const endWelcome = useCallback(() => {
    setFirstRun(false);
    navigate('/inicio');
  }, []);

  if (firstRun || section === 'bienvenida') {
    return (
      <WelcomeScreen onDone={endWelcome} />
    );
  }

  // Las herramientas existen sueltas, desde «¿Qué necesitas?», y dentro de un proyecto, desde «Herramientas» (#/proyectos/<id>/…).
  const inside = section === 'proyectos' && !!sub && (kind === 'necesito' || kind === 'usar');
  const needs = section === 'necesito' || (inside && kind === 'necesito');
  const groupId = section === 'necesito' ? sub : needs ? third : undefined;
  const introId = section === 'necesito' ? kind : needs ? fourth : undefined;
  const group = CATEGORIES.find((c) => c === groupId);
  const intro = group && introId ? findTool(introId) : undefined;
  const newType = PROJECT_TYPES.find((ty) => ty === kind);
  let screen;
  if (section === 'herramientas' && sub) screen = <ToolRoute key={sub} id={sub} />;
  else if (inside && kind === 'usar' && third) screen = <ToolRoute key={`${sub}-${third}`} id={third} />;
  else if (intro) screen = <ToolIntroScreen key={intro.id} tool={intro} />;
  else if (needs && inside) screen = <ProjectToolsScreen key={sub} projectId={sub} rest={third === REST} />;
  else if (group) screen = <GroupScreen key={group} group={group} />;
  else if (needs) screen = <NeedsScreen />;
  else if (section === 'ayuda') screen = <HelpScreen />;
  else if (section === 'ajustes' && sub === 'datos') screen = <DataScreen />;
  else if (section === 'ajustes' && sub === 'lineas') screen = <LinesScreen />;
  else if (section === 'ajustes') screen = <SettingsScreen persisted={persisted} />;
  else if (section !== 'proyectos' || !sub) screen = null;
  else if (sub === 'nuevo') screen = <ProjectFormScreen key={newType} type={newType} />;
  else if (kind === 'editar') screen = <ProjectFormScreen key={sub} id={sub} />;
  else if (kind === 'historial') screen = <ProjectHistoryScreen key={sub} id={sub} />;
  else if (kind === 'm' && third) screen = <MeasurementRoute key={third} projectId={sub} id={third} />;
  else if (kind && (PROJECT_TABS as readonly string[]).includes(kind)) screen = <ProjectScreen key={`${sub}-${kind}`} id={sub} tab={kind as ProjectTab} />;
  else screen = <ProjectScreen key={sub} id={sub} />;

  if (!screen)
    return (
      <main>
        <HomeScreen />
        <div className="relative z-50">
          <HealthBanner />
        </div>
      </main>
    );
  return (
    <div className="isolate min-h-dvh overflow-x-clip bg-bg text-text">
      {section === 'proyectos' && sub && sub !== 'nuevo' && <ProjectTint id={sub} />}
      <main className="pb-(--nav-h)">
        <HealthBanner />
        {screen}
      </main>
      <HomeButton />
    </div>
  );
}
