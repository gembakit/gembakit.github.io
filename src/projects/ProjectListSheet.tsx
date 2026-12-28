import { ChevronRight, CircleCheck, CloudUpload, FolderPlus, TriangleAlert } from 'lucide-react';
import { useI18n } from '../i18n';
import { db, type Project } from '../data/db';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';
import { navigate } from '../app/router';
import { coverAccent } from './Cover';
import { useLive } from './live';
import { sheetStatus, type SheetStatus } from './sheetSync';
import { actionDue, listProjects, normalizeAction } from './store';

/** Todos los proyectos de un vistazo, para saltar a uno sin deslizar: su fase, sus mediciones, lo que vence y su hoja. */
export function ProjectListSheet({ open, onClose, projects, onPick }: { open: boolean; onClose: () => void; projects: Project[]; onPick: (id: string) => void }) {
  const { t } = useI18n();
  const p = t.projects;
  const info = useLive(async () => {
    if (!open) return {};
    const measurements = await db.analyses.where('deleted').equals(0).toArray();
    const actions = (await db.actions.where('deleted').equals(0).toArray()).map(normalizeAction);
    const out: Record<string, { count: number; overdue: number; soon: number; sheet: SheetStatus | null }> = {};
    for (const pr of await listProjects()) {
      const s = await sheetStatus(pr.id);
      out[pr.id] = { count: measurements.filter((m) => m.projectId === pr.id).length, ...actionDue(actions.filter((a) => a.projectId === pr.id)), sheet: s.link ? s : null };
    }
    return out;
  }, [open]);
  return (
    <Sheet open={open} onClose={onClose} title={t.home.cover.all}>
      <ul className="flex flex-col">
        {projects.map((pr) => {
          const x = info?.[pr.id];
          return (
            <li key={pr.id} className="border-b border-line last:border-b-0">
              <button type="button" onClick={() => onPick(pr.id)} className="press grid min-h-18 w-full grid-cols-[4px_minmax(0,1fr)_20px] items-center gap-3.5 py-3 text-left">
                <span aria-hidden className="h-full min-h-11 rounded-full" style={{ background: coverAccent(pr.type) }} />
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-display text-[18px] leading-tight font-bold wrap-anywhere">{pr.name}</span>
                  <span className="text-[14px] text-muted">
                    {[p.types[pr.type].name, pr.phase ? p.phases[pr.phase] : null, p.count(x?.count ?? 0)].filter(Boolean).join(' · ')}
                  </span>
                  {x && (x.overdue > 0 || x.soon > 0) && (
                    <span className={`flex items-center gap-1.5 text-[13.5px] font-semibold ${x.overdue ? 'text-bad' : ''}`}>
                      <TriangleAlert aria-hidden size={16} className={`shrink-0 ${x.overdue ? 'text-bad' : 'text-warn'}`} />
                      {[x.overdue ? t.tools.acciones.overdue(x.overdue) : null, x.soon ? t.tools.acciones.dueSoon(x.soon) : null].filter(Boolean).join(' · ')}
                    </span>
                  )}
                  {x?.sheet && (
                    <span className="flex items-center gap-1.5 text-[13.5px] text-muted">
                      {x.sheet.pending ? <CloudUpload aria-hidden size={16} className="shrink-0 text-accent-ink" /> : <CircleCheck aria-hidden size={16} className="shrink-0 text-ok" />}
                      {x.sheet.pending ? t.gsheet.listPending(x.sheet.pending) : t.gsheet.listUpToDate}
                    </span>
                  )}
                </span>
                <ChevronRight aria-hidden size={20} className="text-muted" />
              </button>
            </li>
          );
        })}
      </ul>
      <Button icon={FolderPlus} className="w-full" onClick={() => navigate('/proyectos/nuevo')}>
        {p.newProject}
      </Button>
    </Sheet>
  );
}
