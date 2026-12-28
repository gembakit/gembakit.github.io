import { useI18n } from '../../i18n';
import { Button } from '../../ui/Button';
import { BackBar, BottomAction, Screen, Title } from '../../ui/Layout';
import type { ToolDef } from '../../tools/types';
import { introOrigin, navigate } from '../router';

/** Presentación de una herramienta: qué contesta, para qué sirve, cómo responde y qué hace falta. */
export function ToolIntroScreen({ tool }: { tool: ToolDef }) {
  const { t } = useI18n();
  const x = t.home.tools[tool.id]!;
  return (
    <Screen>
      <BackBar text={tool.text(t).name} onBack={() => navigate(introOrigin() ?? `/inicio/${tool.category}`)} backLabel={t.common.back} />
      <Title>{x.question}</Title>
      <p className="text-[17px] leading-relaxed">{x.purpose}</p>
      <section className="flex flex-col gap-1.5 rounded-[22px] bg-soft p-4.5">
        <h2 className="text-[14px] text-muted">{t.home.answerLabel}</h2>
        <p className="font-display text-[20px] leading-snug font-bold">{x.answer}</p>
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
        <Button variant="primary" className="w-full" onClick={() => navigate(`/herramientas/${tool.id}`)}>
          {t.home.start}
        </Button>
      </BottomAction>
    </Screen>
  );
}
