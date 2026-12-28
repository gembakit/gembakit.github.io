import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, ChevronLeft, FolderPlus, Plus, Save, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { ContextField, Project, ProjectType } from '../../data/db';
import { Button, IconButton } from '../../ui/Button';
import { Card, DetailHeader, Hero, HeroIcon, Label, Screen } from '../../ui/Layout';
import { useToast } from '../../ui/Toast';
import { defaultFields, firstPhase, newFieldId, PHASES, PROJECT_TYPES } from '../../projects/model';
import { createProject, getProject, updateProject } from '../../projects/store';
import { Field, FormError, inputClass } from '../../projects/SaveSheet';
import { useLive } from '../../projects/live';
import { coverAccent, CoverStrip, isFlipped } from '../../projects/Cover';
import { PhaseTrack } from '../../projects/PhaseTrack';
import { useTheme } from '../../ui/theme/ThemeProvider';
import { COVER, morph } from '../morph';
import { navigate } from '../router';

/** Crear un proyecto (sin `id`) o editar uno: nombre, tipo, objetivo y campos de contexto. */
export function ProjectFormScreen({ id, type }: { id?: string; type?: ProjectType }) {
  const { t } = useI18n();
  const project = useLive(() => (id ? getProject(id) : Promise.resolve(null)), [id]);
  if (id && project === undefined) return null;
  if (id && !project) {
    return (
      <Screen>
        <DetailHeader title={t.projects.notFound} onBack={() => navigate('/inicio')} backLabel={t.common.back} />
      </Screen>
    );
  }
  return <ProjectForm project={id ? project! : null} initialType={type} />;
}

function ProjectForm({ project, initialType = 'dmaic' }: { project: Project | null; initialType?: ProjectType }) {
  const { t } = useI18n();
  const p = t.projects;
  const f = p.form;
  const toast = useToast();
  const ids = useId();
  const [name, setName] = useState(project?.name ?? '');
  const [type, setType] = useState<ProjectType>(project?.type ?? initialType);
  const [goal, setGoal] = useState(project?.goal ?? '');
  const [fields, setFields] = useState<ContextField[]>(() => project?.fields ?? defaultFields(p.fields));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const back = () => (project ? navigate(`/proyectos/${project.id}`) : morph('/inicio', COVER));

  // La pantalla toma la portada y el color del tipo que se va eligiendo; al salir, los del proyecto (o ninguno).
  const { setTint } = useTheme();
  const own = useRef(project?.type ?? null);
  own.current = project?.type ?? null;
  useLayoutEffect(() => setTint(type), [type, setTint]);
  useLayoutEffect(() => () => setTint(own.current), [setTint]);

  const submit = async () => {
    if (!name.trim()) return setError(f.nameRequired);
    if (busy) return;
    setBusy(true);
    const cleanFields = fields.map((x) => ({ ...x, label: x.label.trim() })).filter((x) => x.label);
    if (!project) {
      const created = await createProject({ name, type, goal, fields: cleanFields });
      navigate(`/proyectos/${created.id}`);
      return;
    }
    // Con otro tipo, la fase actual se queda si el tipo nuevo la tiene; si no, vuelve a la primera.
    const phase = type === project.type || PHASES[type].includes(project.phase) ? project.phase : firstPhase(type);
    await updateProject(project.id, { name: name.trim(), type, goal: goal.trim(), fields: cleanFields, phase });
    toast(f.saved, { tone: 'ok' });
    back();
  };

  return (
    <Screen>
      {/* La portada tal como va a quedar: cambia con el tipo y con el nombre mientras se escribe. */}
      <Hero tall cover={type} flip={!!project && isFlipped(project.id)}>
        <div className="flex items-center gap-3">
          <HeroIcon icon={ChevronLeft} label={t.common.back} onClick={back} />
          <h1 className="text-[16px] font-semibold text-white/85">{project ? f.editTitle : f.title}</h1>
        </div>
        <div className="flex flex-col gap-3 pt-32 short:pt-20">
          <p className="text-[13px] font-semibold tracking-[0.16em] text-(--cover) uppercase">{p.types[type].name}</p>
          <p aria-hidden className={`line-clamp-3 font-display text-[clamp(30px,9vw,40px)] leading-[1.05] font-bold tracking-tight text-balance wrap-anywhere ${name.trim() ? '' : 'text-white/65'}`}>
            {name.trim() || f.namePreview}
          </p>
          <div className="pt-1">
            <PhaseTrack type={type} phase={project && PHASES[type].includes(project.phase) ? project.phase : firstPhase(type)} />
          </div>
        </div>
      </Hero>
      <Card>
        <Field label={f.name} htmlFor={`${ids}n`}>
          <input
            id={`${ids}n`}
            className={inputClass}
            value={name}
            placeholder={f.namePlaceholder}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
          />
        </Field>
        <Field label={f.goal} htmlFor={`${ids}g`}>
          <textarea
            id={`${ids}g`}
            rows={2}
            value={goal}
            placeholder={f.goalPlaceholder}
            onChange={(e) => setGoal(e.target.value)}
            className="w-full rounded-[9px] border-[1.5px] border-line bg-surface px-3 py-2.5 text-[16px] leading-snug outline-none placeholder:text-muted focus:border-accent"
          />
        </Field>
      </Card>

      <Card>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2">
            <Label>{f.type}</Label>
          </legend>
          {PROJECT_TYPES.map((ty) => (
            <label
              key={ty}
              style={{ '--cover': coverAccent(ty) } as CSSProperties}
              className={`press relative isolate grid min-h-18 cursor-pointer grid-cols-[minmax(0,1fr)_28px] items-center gap-3 overflow-hidden rounded-[12px] border p-3.5 text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${type === ty ? 'border-(--cover) shadow-[0_0_0_1px_var(--cover),0_10px_28px_-14px_var(--cover)]' : 'border-white/16'}`}
            >
              <CoverStrip id={ty} />
              <input type="radio" name={`${ids}t`} value={ty} checked={type === ty} onChange={() => setType(ty)} className="sr-only" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-display text-[17.5px] leading-tight font-bold">{p.types[ty].name}</span>
                <span className="text-[13.5px] leading-snug text-white/80">{p.types[ty].desc}</span>
              </span>
              <span aria-hidden className={`grid size-7 place-items-center rounded-full ${type === ty ? 'bg-(--cover) text-[#0b0b0d]' : 'border-[1.5px] border-white/50 bg-black/30'}`}>
                {type === ty && <Check size={17} strokeWidth={3} />}
              </span>
            </label>
          ))}
        </fieldset>
        {project && type !== project.type && <p className="text-[14px] leading-relaxed text-muted">{f.typeChangeHint}</p>}
      </Card>

      <Card>
        <Label>{f.fields}</Label>
        <p className="text-[14px] leading-relaxed text-muted">{f.fieldsHint}</p>
        {project && <p className="text-[14px] leading-relaxed text-muted">{f.fieldsEditHint}</p>}
        <ul className="flex flex-col gap-2">
          {fields.map((fd, i) => (
            <li key={fd.id} className="flex items-center gap-2">
              <input
                aria-label={f.fieldLabel(i + 1)}
                className={inputClass}
                value={fd.label}
                onChange={(e) => setFields((all) => all.map((x) => (x.id === fd.id ? { ...x, label: e.target.value } : x)))}
              />
              <IconButton icon={X} label={f.removeField(fd.label || String(i + 1))} onClick={() => setFields((all) => all.filter((x) => x.id !== fd.id))} />
            </li>
          ))}
        </ul>
        <Button icon={Plus} className="self-start" onClick={() => setFields((all) => [...all, { id: newFieldId(all), label: '' }])}>
          {f.addField}
        </Button>
      </Card>

      {error && <FormError>{error}</FormError>}
      <Button variant="primary" icon={project ? Save : FolderPlus} className="w-full" disabled={busy} onClick={() => void submit()}>
        {project ? f.saveChanges : f.create}
      </Button>
    </Screen>
  );
}
