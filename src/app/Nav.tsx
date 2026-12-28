import { CircleHelp, FolderKanban, House } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useI18n } from '../i18n';
import { navigate } from './router';

const TABS: { id: 'inicio' | 'proyectos' | 'ayuda'; icon: LucideIcon; label: (t: ReturnType<typeof useI18n>['t']) => string }[] = [
  { id: 'inicio', icon: House, label: (t) => t.nav.home },
  { id: 'proyectos', icon: FolderKanban, label: (t) => t.nav.projects },
  { id: 'ayuda', icon: CircleHelp, label: (t) => t.nav.help },
];

/** Barra inferior flotante (móvil): Inicio, Proyectos y Ayuda. */
export function BottomNav({ active }: { active: string }) {
  const { t } = useI18n();
  return (
    <nav
      aria-label={t.nav.main}
      className="fixed inset-x-0 bottom-0 z-40 px-[max(12px,env(safe-area-inset-left))] pb-[max(12px,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="raised mx-auto grid h-[68px] max-w-[480px] grid-cols-3 items-center gap-1 rounded-[24px] px-1.5">
        {TABS.map((tab) => {
          const on = active === tab.id;
          return (
            <a
              key={tab.id}
              href={`#/${tab.id}`}
              aria-current={on ? 'page' : undefined}
              onClick={() => window.scrollTo({ top: 0 })}
              className={`flex min-h-14 flex-col items-center justify-center gap-[3px] rounded-[18px] text-[13px] font-semibold ${on ? 'bg-soft text-accent-ink' : 'text-muted'}`}
            >
              <tab.icon aria-hidden size={22} strokeWidth={1.8} />
              <span className="max-w-full truncate px-0.5">{tab.label(t)}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}

/** Menú lateral (pantallas anchas). */
export function SideNav({ active }: { active: string }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t.nav.main} className="fixed inset-y-0 left-0 z-40 hidden w-(--side-w) flex-col gap-1 border-r border-line bg-surface px-3 py-5 md:flex">
      <div className="px-3 pb-4 font-display text-[19px] font-bold tracking-tight">{t.app.name}</div>
      {TABS.map((tab) => {
        const on = active === tab.id;
        return (
          <a
            key={tab.id}
            href={`#/${tab.id}`}
            aria-current={on ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate(`/${tab.id}`);
            }}
            className={`flex min-h-12 items-center gap-3 rounded-[12px] px-3 text-[14.5px] font-semibold ${on ? 'raised-sm text-text' : 'text-muted'}`}
          >
            <tab.icon aria-hidden size={20} strokeWidth={1.8} />
            {tab.label(t)}
          </a>
        );
      })}
    </nav>
  );
}
