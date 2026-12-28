import { Check } from 'lucide-react';
import { useI18n } from '../i18n';
import type { ProjectType } from '../data/db';
import { PHASES } from './model';

type State = 'done' | 'current' | 'todo';

/** Estado de cada fase: las anteriores a la actual, completadas; las siguientes, pendientes. */
export function phaseStates(type: ProjectType, current: string): { id: string; state: State }[] {
  const phases = PHASES[type];
  const at = phases.indexOf(current);
  return phases.map((id, i) => ({ id, state: i < at ? 'done' : i === at ? 'current' : 'todo' }));
}

const LOOK: Record<State, string> = {
  current: 'z-1 bg-(--cover) text-[#0b0b0d] shadow-[0_0_34px_-4px_var(--cover)]',
  done: 'bg-[color-mix(in_srgb,var(--cover)_24%,rgb(12_12_15/0.62))] text-(--cover)',
  todo: 'bg-[rgb(12_12_15/0.5)] text-white/70',
};

/**
 * Recorrido de fases sobre la portada: una casilla grande por fase (D·M·A·I·C),
 * con lo completado (✓), lo actual (encendida) y lo pendiente, y debajo en qué
 * fase va. Usa el color de la portada (`--cover`). Con `onPick`, tocar una fase
 * la hace la actual.
 */
export function PhaseTrack({ type, phase, onPick }: { type: ProjectType; phase: string; onPick?: (id: string) => void }) {
  const { t } = useI18n();
  const p = t.projects;
  const states = phaseStates(type, phase);
  if (!states.length) return null;
  const letters = p.letters[type] ?? [];
  const names = states.map((s) => p.phases[s.id] ?? s.id);
  const at = states.findIndex((s) => s.state === 'current');
  const cell = 'relative grid min-w-0 flex-1 place-items-center font-display text-[24px] leading-none max-[345px]:text-[20px] font-bold backdrop-blur-md [text-shadow:none]';

  return (
    <div className="flex shrink-0 flex-col gap-2.5 short:gap-1.5">
      <div role={onPick ? 'group' : undefined} aria-label={onPick ? p.phase : undefined} aria-hidden={onPick ? undefined : true} className={`flex ${onPick ? 'h-16 gap-1.5' : 'h-13 gap-px short:h-11'}`}>
        {states.map((s, i) => {
          const inner = (
            <>
              {letters[i]}
              {s.state === 'done' && <Check aria-hidden size={12} strokeWidth={3.2} className="absolute top-1.5 right-1.5" />}
            </>
          );
          return onPick ? (
            <button
              key={s.id}
              type="button"
              aria-pressed={s.state === 'current'}
              aria-label={`${names[i]}${s.state === 'done' ? ` (${p.phaseDone})` : ''}`}
              onClick={() => onPick(s.id)}
              className={`press rounded-[11px] border border-white/22 ${cell} ${LOOK[s.state]}`}
            >
              {inner}
            </button>
          ) : (
            <span key={s.id} className={`first:rounded-l-[10px] last:rounded-r-[10px] ${cell} ${LOOK[s.state]}`}>
              {inner}
            </span>
          );
        })}
      </div>
      {at >= 0 && (
        <p className="text-[15px] text-white/80">
          {p.phaseOf(at + 1, states.length)} · <strong className="font-semibold text-white">{names[at]}</strong>
        </p>
      )}
    </div>
  );
}
