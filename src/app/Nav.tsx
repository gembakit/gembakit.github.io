import { House } from 'lucide-react';
import { useI18n } from '../i18n';
import { HOME, navigate } from './router';

/**
 * El único botón de la barra: Inicio, siempre abajo y en el centro. `onCover`:
 * sobre una portada, de cristal y sin el fundido que tapa el contenido al pasar.
 */
export function HomeButton({ onCover = false, onHome }: { onCover?: boolean; onHome?: () => void }) {
  const { t } = useI18n();
  return (
    <nav
      aria-label={t.nav.main}
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex h-(--nav-h) items-start justify-center pt-2.5 ${onCover ? '' : 'bg-linear-to-t from-bg from-55% to-transparent'}`}
    >
      <a
        href="#/inicio"
        aria-current={onCover ? 'page' : undefined}
        onClick={(e) => {
          e.preventDefault();
          navigate(HOME);
          onHome?.();
        }}
        className={`press glass pointer-events-auto flex h-13 items-center gap-2.5 rounded-full px-6 text-[15px] font-semibold text-white ${onCover ? '' : 'bg-[#17171a]!'}`}
      >
        <House aria-hidden size={21} strokeWidth={1.8} />
        {t.nav.home}
      </a>
    </nav>
  );
}
