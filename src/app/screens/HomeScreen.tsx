import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, LayoutList, Settings, type LucideIcon } from 'lucide-react';
import { useI18n } from '../../i18n';
import { db, type Project } from '../../data/db';
import { PROJECT_TYPES } from '../../projects/model';
import { coverAccent, CoverArt, summaryLines, type CoverId } from '../../projects/Cover';
import { PhaseTrack } from '../../projects/PhaseTrack';
import { ProjectListSheet } from '../../projects/ProjectListSheet';
import { useLive } from '../../projects/live';
import { byActivity } from '../../projects/nextStep';
import { listProjects } from '../../projects/store';
import { useTheme } from '../../ui/theme/ThemeProvider';
import { HomeButton } from '../Nav';
import { clearIntroOrigin, navigate, needsPath } from '../router';

const NEW = 'nuevo';
// Mientras la app está abierta: la última lista (para que el Inicio salga al instante) y la portada en la que se estaba.
let known: Project[] | undefined;
let place: string | null = null;
/** Deja el Inicio puesto en la portada de este proyecto. */
export const showOnHome = (projectId: string | null) => {
  place = projectId;
};

function GlassIcon({ icon: Icon, label, onClick, className = '' }: { icon: LucideIcon; label: string; onClick: () => void; className?: string }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={`press glass grid size-12 shrink-0 place-items-center rounded-full text-white ${className}`}>
      <Icon aria-hidden size={21} strokeWidth={1.8} />
    </button>
  );
}

/** Una portada a pantalla completa: el dibujo detrás, un velo para que se lea y el texto abajo. */
function Cover({ id, flip, active, label, children }: { id: CoverId; flip?: boolean; active: boolean; label: string; children: ReactNode }) {
  return (
    <li aria-label={label} className="cover relative h-full w-full shrink-0 bg-[#070709]" style={{ '--cover': coverAccent(id) } as CSSProperties}>
      <div aria-hidden className="cover-art absolute inset-0">
        <CoverArt id={id} flip={flip} className={active ? 'cover-on' : ''} />
      </div>
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_7_9/0.5)_0%,transparent_18%,transparent_34%,rgb(7_7_9/0.62)_56%,rgb(7_7_9/0.9)_82%)] landscape:bg-[linear-gradient(90deg,rgb(7_7_9/0.9)_0%,rgb(7_7_9/0.66)_36%,transparent_72%),linear-gradient(0deg,rgb(7_7_9/0.8),transparent_40%)]" />
      <div className="cover-text absolute inset-x-0 isolate top-[calc(env(safe-area-inset-top)+68px)] bottom-(--dock) flex flex-col justify-end px-5 md:px-14">{children}</div>
    </li>
  );
}

const eyebrow = 'flex items-center gap-3 text-[13px] font-semibold tracking-[0.16em] text-(--cover) uppercase before:h-px before:w-7 before:bg-(--cover)';
const headline = 'font-display text-[clamp(31px,9.6vw,44px)] leading-[1.03] font-bold tracking-tight text-balance text-white wrap-anywhere md:text-[60px] short:text-[27px]';

function ProjectCover({ project, flip, active, onOpen }: { project: Project; flip: boolean; active: boolean; onOpen: () => void }) {
  const { t } = useI18n();
  const lines = summaryLines(project);
  return (
    <Cover id={project.type} flip={flip} active={active} label={project.name}>
      <div className="cover-veil relative flex max-h-full max-w-140 flex-col gap-3.5 short:gap-2.5">
        <p className={eyebrow}>{t.projects.types[project.type].name}</p>
        <h2 className={`${headline} line-clamp-3 shrink-0 pb-0.5`}>{project.name}</h2>
        <PhaseTrack type={project.type} phase={project.phase} />
        {lines.length > 0 ? (
          <ul className="fade-foot flex min-h-12 flex-col gap-2 short:gap-1 overflow-y-auto overscroll-contain pb-4 [scrollbar-width:none]">
            {lines.map((l, i) => (
              <li key={i} className="grid grid-cols-[6px_minmax(0,1fr)] gap-3 text-[16px] leading-[1.45] text-white/90 wrap-anywhere">
                <span aria-hidden className="mt-[9px] size-1.5 rounded-full bg-(--cover)" />
                {l}
              </li>
            ))}
          </ul>
        ) : (
          <p className="line-clamp-4 shrink-0 text-[16px] leading-[1.45] text-white/75">{project.goal || t.home.cover.noNotes}</p>
        )}
        <button type="button" onClick={onOpen} className="press flex min-h-12 shrink-0 items-center gap-3.5 self-start font-display text-[22px] font-bold text-white">
          {t.home.cover.open}
          <span aria-hidden className="grid size-8 place-items-center rounded-full bg-(--cover) text-[#0b0b0d]">
            <ArrowRight size={18} strokeWidth={2.4} />
          </span>
        </button>
      </div>
    </Cover>
  );
}

/** La última portada: crear un proyecto eligiendo su tipo. */
function NewCover({ first, active }: { first: boolean; active: boolean }) {
  const { t } = useI18n();
  const c = t.home.cover;
  const title = first ? c.first : t.projects.newProject;
  return (
    <Cover id="nuevo" active={active} label={title}>
      <div className="cover-veil relative flex max-w-140 flex-col gap-3 short:gap-2">
        <h2 className={headline}>{title}</h2>
        <p className="text-[16px] text-white/80">{c.pick}</p>
        <ul className="flex flex-col">
          {PROJECT_TYPES.map((ty) => (
            <li key={ty} className="border-t border-white/16">
              <button type="button" onClick={() => navigate(`/proyectos/nuevo/${ty}`)} className="press grid min-h-12 w-full grid-cols-[8px_minmax(0,1fr)_20px] items-center gap-3.5 text-left text-[17px] font-semibold text-white">
                <span aria-hidden className="size-2 rounded-full" style={{ background: coverAccent(ty) }} />
                {t.projects.types[ty].name}
                <ArrowRight aria-hidden size={18} className="text-white/60" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Cover>
  );
}

/**
 * Inicio: el punto de partida. Un proyecto por pantalla, con su portada; se
 * pasa de uno a otro deslizando. Encima, todos los proyectos y el engranaje;
 * debajo, «¿Qué necesitas?» para trabajar sin proyecto.
 */
export function HomeScreen() {
  const { t } = useI18n();
  const c = t.home.cover;
  const { setPaintAs } = useTheme();
  const live = useLive(async () => {
    const projects = await listProjects();
    const measurements = await db.analyses.where('deleted').equals(0).toArray();
    const actions = await db.actions.where('deleted').equals(0).toArray();
    return byActivity(projects, measurements, actions);
  }, []);
  if (live) known = live;
  const projects = live ?? known;
  const ids = projects ? [...projects.map((p) => p.id), NEW] : [];
  const order = ids.join();

  const track = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(() => Math.max(0, place ? ids.indexOf(place) : 0));
  const [listing, setListing] = useState(false);
  const closeList = useCallback(() => setListing(false), []);

  // La portada va siempre en oscuro, también la barra del teléfono y las ventanas que se abren encima.
  useLayoutEffect(() => {
    setPaintAs('grafito', 'dark');
    document.documentElement.style.setProperty('--cta-h', '100px');
    return () => {
      setPaintAs(null);
      document.documentElement.style.removeProperty('--cta-h');
    };
  }, [setPaintAs]);
  useEffect(clearIntroOrigin, []);

  // Al entrar (o si cambia la lista), en la misma portada en la que se estaba.
  useLayoutEffect(() => {
    const el = track.current;
    if (!el || !order) return;
    const at = Math.max(0, place ? order.split(',').indexOf(place) : 0);
    el.scrollLeft = at * el.clientWidth;
    setIndex(at);
  }, [order]);

  const onScroll = () => {
    const el = track.current;
    if (!el || !el.clientWidth) return;
    const at = Math.min(ids.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
    place = ids[at] ?? null;
    if (at !== index) setIndex(at);
  };
  const goTo = (at: number) => track.current?.scrollTo?.({ left: at * track.current.clientWidth, behavior: 'smooth' });
  const open = (id: string) => {
    place = id;
    navigate(`/proyectos/${id}`);
  };

  // Dos proyectos del mismo tipo seguidos no enseñan el mismo dibujo: el segundo va reflejado.
  const seen: Record<string, number> = {};
  const flips = (projects ?? []).map((p) => (seen[p.type] = (seen[p.type] ?? 0) + 1) % 2 === 0);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#070709] text-white [--dock:calc(var(--nav-h)+92px)] short:[--nav-h:calc(70px+env(safe-area-inset-bottom))] short:[--dock:calc(var(--nav-h)+84px)]">
      <h1 className="sr-only">{t.nav.home}</h1>
      <ul ref={track} aria-label={c.label} tabIndex={0} onScroll={onScroll} className="covers flex h-full overflow-x-auto overflow-y-hidden outline-none">
        {projects?.map((p, i) => (
          <ProjectCover key={p.id} project={p} flip={flips[i]!} active={i === index} onOpen={() => open(p.id)} />
        ))}
        {projects && <NewCover first={projects.length === 0} active={index === projects.length} />}
      </ul>

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 px-5 pt-[calc(env(safe-area-inset-top)+12px)] md:px-14">
        <p className="font-display text-[19px] font-bold tracking-tight text-white">{t.app.name}</p>
        <div className="pointer-events-auto flex gap-2">
          {projects && projects.length > 1 && <GlassIcon icon={LayoutList} label={c.all} onClick={() => setListing(true)} />}
          <GlassIcon icon={Settings} label={c.gear} onClick={() => navigate('/ayuda')} />
        </div>
      </header>

      {ids.length > 1 && (
        <div className="hidden md:block">
          <GlassIcon icon={ChevronLeft} label={c.prev} onClick={() => goTo(index - 1)} className={`absolute! top-1/2 left-3 ${index === 0 ? 'invisible' : ''}`} />
          <GlassIcon icon={ChevronRight} label={c.next} onClick={() => goTo(index + 1)} className={`absolute! top-1/2 right-3 ${index === ids.length - 1 ? 'invisible' : ''}`} />
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-(--nav-h) flex flex-col gap-3 px-5 md:px-14">
        <div className="flex h-5 max-w-140 items-center gap-1.5">
          <span className="sr-only" aria-live="polite">
            {ids.length > 1 ? c.position(index + 1, ids.length) : ''}
          </span>
          {ids.length > 1 &&
            ids.map((id, i) => (
              <span key={id} aria-hidden className={`h-[3px] max-w-10 flex-1 rounded-full transition-colors duration-300 ${i === index ? 'bg-white' : 'bg-white/28'}`} />
            ))}
        </div>
        <button
          type="button"
          onClick={() => navigate(needsPath())}
          className="press pointer-events-auto flex min-h-14 w-full max-w-140 items-center justify-between gap-3 rounded-[12px] bg-white px-5 text-left font-display text-[19px] font-bold text-[#0b0b0d]"
        >
          {t.home.title}
          <ArrowRight aria-hidden size={21} />
        </button>
      </div>

      <HomeButton onCover onHome={() => goTo(0)} />
      <ProjectListSheet
        open={listing}
        onClose={closeList}
        projects={projects ?? []}
        onPick={open}
      />
    </div>
  );
}
