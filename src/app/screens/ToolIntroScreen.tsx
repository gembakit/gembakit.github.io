import { useI18n } from '../../i18n';
import { Button } from '../../ui/Button';
import { BottomAction, PageHeader, Screen } from '../../ui/Layout';
import type { ToolDef } from '../../tools/types';
import { useWorkProject } from '../../projects/live';
import { suggestedTools } from '../../projects/phaseGuide';
import { introOrigin, navigate, needsPath, REST, toolPath, workProjectId } from '../router';

/** Presentación de una herramienta: qué contesta, para qué sirve, cómo responde y qué hace falta. */
export function ToolIntroScreen({ tool }: { tool: ToolDef }) {
  const { t } = useI18n();
  const x = t.home.tools[tool.id]!;
  const pid = workProjectId();
  const project = useWorkProject();
  // Sin origen (la app se reabrió aquí), la flecha va a la lista donde está la herramienta.
  const list = project ? needsPath(pid, suggestedTools(project.type).has(tool.id) ? undefined : REST) : needsPath(pid, pid ? undefined : tool.category);
  // Las acciones son del proyecto: dentro de uno, «Empezar» va directo a las suyas.
  const start = pid && tool.id === 'acciones' ? `/proyectos/${pid}/acciones` : toolPath(tool.id, pid);
  return (
    <Screen>
      <PageHeader over={tool.text(t).name} title={x.question} onBack={() => navigate(introOrigin() ?? list)} backLabel={t.common.back} />
      <p className="text-[17px] leading-relaxed">{x.purpose}</p>
      <section className="flex flex-col gap-2 border-l-2 border-accent py-1 pl-4.5">
        <h2 className="text-[14px] text-muted">{t.home.answerLabel}</h2>
        <p className="font-display text-[23px] leading-[1.25] font-bold text-balance">{x.answer}</p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-display text-[19px] font-bold">{t.home.needsLabel}</h2>
        <ul className="flex flex-col gap-1.5">
          {x.needs.map((n) => (
            <li key={n} className="grid grid-cols-[8px_minmax(0,1fr)] gap-3 text-[16px] leading-normal">
              <span aria-hidden className="mt-2 size-2 rounded-full bg-accent" />
              {n}
            </li>
          ))}
        </ul>
      </section>
      <BottomAction>
        <Button variant="primary" className="w-full" onClick={() => navigate(start)}>
          {t.home.start}
        </Button>
      </BottomAction>
    </Screen>
  );
}
