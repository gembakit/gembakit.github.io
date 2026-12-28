import { useEffect, useId, useLayoutEffect, useState } from 'react';
import { useI18n } from '../../i18n';
import { PageHeader, Screen } from '../../ui/Layout';
import { RowButton } from '../../ui/RowButton';
import { GROUP_ICONS } from '../../tools/groupIcons';
import { introPath, TOOLS } from '../../tools/registry';
import { CATEGORIES } from '../../tools/types';
import { useWorkProject } from '../../projects/live';
import { suggestedTools } from '../../projects/phaseGuide';
import { clearIntroOrigin, currentPath, introOrigin, navigate, needsPath, openIntro, REST } from '../router';

// Altura a la que se dejó la lista al abrir una herramienta, para volver al mismo sitio.
let leftAt = 0;

/**
 * «Herramientas», dentro de un proyecto: las sugeridas para su tipo y, en otra
 * pestaña, el resto. Las dos repartidas en los mismos cinco grupos.
 */
export function ProjectToolsScreen({ projectId, rest }: { projectId: string; rest: boolean }) {
  const { t } = useI18n();
  const x = t.home.toolbox;
  const project = useWorkProject();
  const panelId = useId();
  const [returnTo] = useState(() => (introOrigin() === currentPath() ? leftAt : 0));
  useEffect(clearIntroOrigin, []);
  const type = project?.type;
  useLayoutEffect(() => {
    if (type && returnTo) window.scrollTo({ top: returnTo });
  }, [type, returnTo]);

  const suggested = type && suggestedTools(type);
  const lists = suggested && { suggested: TOOLS.filter((tool) => suggested.has(tool.id)), rest: TOOLS.filter((tool) => !suggested.has(tool.id)) };
  const shown = lists?.[rest ? 'rest' : 'suggested'] ?? [];
  const open = (toolId: string) => {
    leftAt = window.scrollY;
    openIntro(introPath(toolId, projectId));
  };

  return (
    <Screen>
      <PageHeader over={project?.name ?? ''} title={x.title} lead={t.home.savesHere} onBack={() => navigate(`/proyectos/${projectId}`)} backLabel={t.common.back} />
      {type && lists && (
        <>
          <div role="tablist" aria-label={x.title} className="grid grid-cols-2 gap-1 rounded-[12px] bg-surface-2 p-1">
            {(['suggested', 'rest'] as const).map((k) => {
              const on = (k === 'rest') === rest;
              return (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls={panelId}
                  // Cambiar de pestaña no cuenta como paso: «Atrás» sale de Herramientas.
                  onClick={() => window.location.replace(`#${needsPath(projectId, k === 'rest' ? REST : undefined)}`)}
                  className={`press flex min-h-13 min-w-0 items-center justify-center gap-2 rounded-[10px] px-2 text-[16px] font-semibold ${on ? 'bg-accent text-on-accent' : 'text-text'}`}
                >
                  {x[k]}
                  <span className="text-[14px] tabular-nums opacity-80">{lists[k].length}</span>
                </button>
              );
            })}
          </div>
          <div id={panelId} role="tabpanel" className="flex flex-col gap-7">
            <h2 className="font-display text-[22px] leading-tight font-bold tracking-tight text-balance">{rest ? x.restTitle : x.suggestedFor(t.projects.types[type].name)}</h2>
            {CATEGORIES.map((c) => {
              const tools = shown.filter((tool) => tool.category === c);
              if (!tools.length) return null;
              const Icon = GROUP_ICONS[c];
              return (
                <section key={c} className="flex flex-col gap-3">
                  <h3 className="flex items-center gap-2.5 text-[16px] font-semibold text-accent-ink">
                    <Icon aria-hidden size={19} strokeWidth={1.9} className="shrink-0" />
                    {t.home.groups[c].name}
                  </h3>
                  <ul className="grid gap-2.5 md:grid-cols-2">
                    {tools.map((tool) => (
                      <li key={tool.id}>
                        <RowButton icon={tool.icon} title={t.home.tools[tool.id]!.question} sub={tool.text(t).name} onClick={() => open(tool.id)} />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </Screen>
  );
}
