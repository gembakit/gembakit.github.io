import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_THEME, cssVariables, type Mode, type ThemeId, type TintId } from './themes';

export type ModeChoice = Mode | 'system';

interface ThemeValue {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  modeChoice: ModeChoice;
  setModeChoice: (m: ModeChoice) => void;
  /** Modo efectivo después de resolver "system". */
  mode: Mode;
  /** Pinta la app con otro tema (y modo) sin cambiar lo elegido (la bienvenida y el Inicio van siempre en oscuro); null lo quita. */
  setPaintAs: (t: ThemeId | null, mode?: Mode) => void;
  /** Tipo del proyecto en el que se está: da el acento y la portada de las cabeceras. */
  tint: TintId | null;
  /** Pone como acento el color de un tipo de proyecto mientras se está dentro de él; null lo quita. */
  setTint: (t: TintId | null) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

function systemMode(): Mode {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({
  children,
  initialTheme = DEFAULT_THEME,
  initialMode = 'system',
}: {
  children: ReactNode;
  initialTheme?: ThemeId;
  initialMode?: ModeChoice;
}) {
  const [theme, setTheme] = useState<ThemeId>(initialTheme);
  const [modeChoice, setModeChoice] = useState<ModeChoice>(initialMode);
  const [sysMode, setSysMode] = useState<Mode>(systemMode);
  const [paint, setPaint] = useState<{ theme: ThemeId; mode?: Mode } | null>(null);
  const [tint, setTint] = useState<TintId | null>(null);
  const setPaintAs = useCallback((t: ThemeId | null, m?: Mode) => setPaint(t ? { theme: t, mode: m } : null), []);

  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSysMode(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const mode: Mode = modeChoice === 'system' ? sysMode : modeChoice;

  const shown = paint?.theme ?? theme;
  const shownMode = paint?.mode ?? mode;
  useLayoutEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(cssVariables(shown, shownMode, tint))) root.style.setProperty(k, v);
    root.dataset.theme = shown;
    root.dataset.mode = shownMode;
    root.style.colorScheme = shownMode;
  }, [shown, shownMode, tint]);

  const value = useMemo(
    () => ({ theme, setTheme, modeChoice, setModeChoice, mode, setPaintAs, tint, setTint }),
    [theme, modeChoice, mode, setPaintAs, tint],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  return ctx;
}
