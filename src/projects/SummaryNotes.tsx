import { useEffect, useId, useRef, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { useI18n } from '../i18n';
import type { Project } from '../data/db';
import { Card } from '../ui/Layout';
import { textareaClass } from './SaveSheet';
import { updateProject } from './store';

/** «Notas de resumen»: lo que el usuario quiere ver en la portada del proyecto. Se guarda solo mientras escribe. */
export function SummaryNotes({ project }: { project: Project }) {
  const { t } = useI18n();
  const x = t.home.notes;
  const id = useId();
  const [text, setText] = useState(project.summary ?? '');
  const [saved, setSaved] = useState(false);
  // Lo escrito que aún no está guardado: se guarda a los 0,6 s, al salir de la casilla, al cambiar de pantalla o al dejar la app.
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flush = useRef(() => {});
  flush.current = () => {
    clearTimeout(timer.current);
    if (pending.current === null) return;
    const summary = pending.current;
    pending.current = null;
    void updateProject(project.id, { summary }).then(() => setSaved(true));
  };
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flush.current();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      flush.current();
    };
  }, []);
  // Si llega un cambio de otro aparato y aquí no hay nada a medias, se enseña.
  useEffect(() => {
    if (pending.current === null && document.activeElement?.id !== id) setText(project.summary ?? '');
  }, [project.summary, id]);

  return (
    <Card>
      <div className="flex min-h-6 items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-display text-[20px] leading-tight font-bold">
          {x.title}
        </label>
        {saved && (
          <span role="status" className="flex shrink-0 items-center gap-1.5 text-[13.5px] text-muted">
            <CircleCheck aria-hidden size={15} className="text-ok" />
            {x.saved}
          </span>
        )}
      </div>
      <textarea
        id={id}
        rows={4}
        value={text}
        placeholder={x.placeholder}
        aria-describedby={`${id}h`}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
          pending.current = e.target.value;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => flush.current(), 600);
        }}
        onBlur={() => flush.current()}
        className={`${textareaClass} field-sizing-content resize-none leading-relaxed`}
      />
      <p id={`${id}h`} className="text-[14px] leading-relaxed text-muted">
        {x.hint}
      </p>
    </Card>
  );
}
