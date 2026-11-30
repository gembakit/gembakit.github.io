import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CircleAlert, CircleCheck, CircleX, Lightbulb, TriangleAlert } from 'lucide-react';
import { useI18n } from '../i18n';
import { evaluateGrid, type Value } from '../sheet/evaluate';
import { layoutSheet } from '../sheet/layout';
import type { NumFormat, SheetDef } from '../sheet/types';
import { decimalsFor, exactDecimals } from '../google/sheetsOutput';
import { formatNumber } from './number';

// Documento para imprimir o guardar como PDF (el botón del navegador). Sale
// de la misma definición que la hoja de Google. Diseño «Informe técnico»
// (opción A, elegida por el dueño el 2026-11-30): cabecera de documento, tira
// con los datos de la medición, resultado principal con su veredicto y la
// conclusión, indicadores con su referencia, figura con su pie, avisos, datos
// y resultados en dos columnas, y los datos largos en un anexo. Colores
// estándar de oficina, no los del tema. Número de página en el pie (@page, en
// index.css). Funciona sin conexión.

const MAX_ROWS = 200;
/** Más filas que esto en la tabla de datos: van a un anexo en página aparte. */
const ANNEX_FROM = 45;
/** Hasta tantas filas, la tabla de datos no se parte entre dos páginas. */
const KEEP_WHOLE = 30;

const DOC = {
  navy: '#1F3864',
  blue: '#2F5597',
  light: '#DEEAF6',
  band: '#F2F2F2',
  rule: '#BFBFBF',
  hair: '#D9D9D9',
  text: '#262626',
  ink: '#404040',
  muted: '#595959',
  warnBg: '#FFF2CC',
  warnInk: '#7F6000',
} as const;

const VERDICT = {
  good: { bg: '#E2EFDA', ink: '#375623', Icon: CircleCheck },
  marginal: { bg: '#FBE5D6', ink: '#843C0C', Icon: TriangleAlert },
  bad: { bg: '#F8D7DA', ink: '#9C0006', Icon: CircleX },
} as const;

/** Series de los gráficos al imprimir: la paleta estándar de Office; la 7 (límites de especificación), en rojo. */
const PRINT_SERIES = ['#4472C4', '#ED7D31', '#7F7F7F', '#FFC000', '#5B9BD5', '#70AD47', '#C00000', '#9E480E'];

/** Variables de color para el documento: los gráficos SVG las usan igual que en pantalla. */
const PRINT_VARS = {
  '--text': DOC.text,
  '--muted': DOC.muted,
  '--faint': '#8C8C8C',
  '--line': DOC.hair,
  '--surface': '#FFFFFF',
  '--surface-2': DOC.band,
  '--bad': '#C00000',
  '--ok': '#375623',
  '--warn': '#B26A00',
  // Los dibujos que usan el acento del tema (espina de pescado…) salen en azul marino al imprimir.
  '--accent': DOC.navy,
  '--accent-ink': DOC.navy,
  '--on-accent': '#FFFFFF',
  '--soft': DOC.light,
  '--ok-soft': '#E2EFDA',
  '--warn-soft': DOC.warnBg,
  '--bad-soft': '#F8D7DA',
  ...Object.fromEntries(PRINT_SERIES.map((c, i) => [`--series-${i + 1}`, c])),
} as CSSProperties;

const smallCaps: CSSProperties = { fontSize: '7.5pt', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600, color: DOC.muted };

function fmt(v: Value | undefined, format: NumFormat | undefined, lang: 'es' | 'en', entered = false): string {
  if (typeof v !== 'number') return v === undefined || v === null ? '' : String(v);
  const f = format ?? 'auto';
  if (f === 'text') return String(v);
  // Un dato escrito por el usuario se enseña tal cual.
  const d = entered && f === 'auto' ? exactDecimals(v) : decimalsFor(v, f);
  return f === 'percent' ? `${formatNumber(v * 100, lang, Math.max(0, d - 2), Math.max(0, d - 2))} %` : formatNumber(v, lang, d, d);
}

function H2({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-1.5 text-[9.5pt] font-bold" style={{ color: DOC.navy, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
      {children}
    </h2>
  );
}

/** Tabla de filas: raya azul marino arriba y rayas finas entre filas; la fila principal, en azul claro. */
function Rows({ rows }: { rows: { key: string; cells: string[]; strong?: boolean }[] }) {
  return (
    <table className="w-full border-collapse text-[9pt]" style={{ borderTop: `1px solid ${DOC.navy}` }}>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} style={{ borderBottom: `1px solid ${DOC.hair}`, background: r.strong ? DOC.light : undefined }}>
            {r.cells.map((c, i) => (
              <td
                key={i}
                className={`py-[3px] align-top ${i === 1 ? 'px-2 text-right whitespace-nowrap tabular-nums' : ''} ${i === 0 ? 'pl-1.5' : ''}`}
                style={{ fontWeight: r.strong ? 700 : i === 1 ? 600 : undefined, color: i === 2 ? (r.strong ? DOC.ink : DOC.muted) : undefined }}
              >
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Aviso (amarillo) o consejo y error típico (gris), con icono. */
function Note({ tone, children }: { tone: 'warning' | 'tip'; children: ReactNode }) {
  const warn = tone === 'warning';
  const Icon = warn ? CircleAlert : Lightbulb;
  return (
    <p className="print-avoid grid grid-cols-[14px_minmax(0,1fr)] gap-2 px-2.5 py-1.5 text-[9pt] leading-snug" style={{ background: warn ? DOC.warnBg : DOC.band }}>
      <Icon aria-hidden size={13} className="mt-px" color={warn ? DOC.warnInk : DOC.ink} strokeWidth={2.2} />
      <span>{children}</span>
    </p>
  );
}

export function PrintDoc({ def, figure }: { def: SheetDef; figure?: ReactNode }) {
  const { t, lang } = useI18n();
  const doc = t.sheet.doc;
  const grid = layoutSheet(def);
  let values: Record<string, Value> = {};
  try {
    values = evaluateGrid(grid);
  } catch {
    // Una fórmula que el evaluador no conoce: el documento sale sin ese valor.
  }
  const val = (key: string, format?: NumFormat) => fmt(values[grid.address[key] ?? ''] ?? def.inputs.find((i) => i.key === key)?.value, format, lang);
  const T = def.texts;
  const main = def.results.find((r) => r.main);
  const kpis = def.results.filter((r) => r.summary && !r.main);
  const conclusion = def.reading.find((l) => l.tone === 'conclusion');
  const notes = def.reading.filter((l) => l !== conclusion);
  const table = def.table;
  const tableRows = table ? table.rows.slice(0, MAX_ROWS) : [];
  const annex = !!table && table.rows.length > ANNEX_FROM;
  // Una lista simple de valores se reparte en columnas para no ocupar media página.
  const chunks = !table || tableRows.length < 8 ? 1 : table.columns.length <= 1 ? 3 : table.columns.length === 2 ? 2 : 1;
  const perChunk = Math.max(1, Math.ceil(tableRows.length / chunks));
  const cell = (row: number, colKey: string, format: NumFormat) => {
    const col = table!.columns.findIndex((c) => c.key === colKey);
    const addr = `${'CDE'[col]}${Number(grid.address['label[]']!.split(':')[0]!.slice(1)) + row}`;
    const c = table!.columns[col]!;
    return c.formula ? fmt(values[addr], format, lang) : fmt(tableRows[row]!.values[colKey], format, lang, true);
  };
  const verdict = def.verdict ? { ...VERDICT[def.verdict.tone], text: def.verdict.text } : null;
  const leftColumn = def.inputs.length > 0;

  const dataTable = (from: number, to: number) =>
    table && (
    <table key={from} className="w-full self-start border-collapse text-[9pt]" style={{ borderTop: `1px solid ${DOC.navy}` }}>
      <thead>
        <tr style={{ borderBottom: `1px solid ${DOC.rule}` }}>
          <th className="py-1 text-left" style={smallCaps}>
            {table.labelHead}
          </th>
          {table.columns.map((c) => (
            <th key={c.key} className="py-1 pl-2 text-right" style={smallCaps}>
              {c.head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {tableRows.slice(from, to).map((r, k) => (
          <tr key={from + k} style={{ borderBottom: `1px solid ${DOC.hair}` }}>
            <td className="py-[3px]">{r.label}</td>
            {table.columns.map((c) => (
              <td key={c.key} className="py-[3px] pl-2 text-right tabular-nums">
                {cell(from + k, c.key, c.format)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
    );
  const dataGrid = (
    <div className="grid gap-5" style={{ gridTemplateColumns: `repeat(${chunks}, minmax(0, 1fr))` }}>
      {Array.from({ length: chunks }, (_, k) => k * perChunk)
        .filter((from) => from < tableRows.length)
        .map((from) => dataTable(from, from + perChunk))}
    </div>
  );

  return createPortal(
    <div className="print-root" style={{ ...PRINT_VARS, color: DOC.text, fontFamily: 'Inter, Arial, sans-serif', background: '#fff' }}>
      <div style={{ height: 5, background: DOC.navy }} />
      <div className="mt-3 flex flex-col gap-3.5">
        <p style={smallCaps}>{doc.kicker}</p>

        <header className="flex flex-col gap-1 pb-2.5" style={{ borderBottom: `2px solid ${DOC.navy}` }}>
          <h1 className="text-[20pt] leading-tight font-bold" style={{ color: DOC.navy, letterSpacing: '-0.01em' }}>
            {def.heading}
          </h1>
          <p className="text-[9.5pt]" style={{ color: DOC.ink }}>
            {def.subheading}
          </p>
        </header>

        {def.info && (
          <dl className="flex flex-wrap" style={{ borderTop: `1px solid ${DOC.rule}`, borderLeft: `1px solid ${DOC.rule}` }}>
            {def.info.rows.map((r, i) => (
              // Casillas de un cuarto que crecen hasta llenar la fila; un texto largo ocupa la fila entera.
              <div
                key={`${r.label}${i}`}
                className="px-2.5 py-1.5"
                style={{ flex: r.value.length > 34 ? '1 1 100%' : '1 1 22%', borderRight: `1px solid ${DOC.rule}`, borderBottom: `1px solid ${DOC.rule}` }}
              >
                <dt style={smallCaps}>{r.label}</dt>
                <dd className="mt-0.5 text-[9.5pt] font-semibold whitespace-pre-wrap">{r.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {(main || conclusion) && (
          <section className={`print-avoid grid gap-4 px-4 py-3 ${main && conclusion ? 'grid-cols-[170px_minmax(0,1fr)]' : ''}`} style={{ background: DOC.band }}>
            {main && (
              <div className="flex flex-col gap-1.5">
                <p style={smallCaps}>{doc.main}</p>
                <p className="flex flex-wrap items-baseline gap-x-2" style={{ color: DOC.navy }}>
                  <span className="text-[11pt] font-semibold">{main.label}</span>
                  <span className="text-[26pt] leading-none font-bold tabular-nums">{val(main.key, main.format)}</span>
                </p>
                {verdict && (
                  <p className="inline-flex items-center gap-1.5 self-start rounded px-2 py-0.5 text-[9pt] font-semibold" style={{ background: verdict.bg, color: verdict.ink }}>
                    <verdict.Icon aria-hidden size={12} strokeWidth={2.4} />
                    {verdict.text}
                  </p>
                )}
              </div>
            )}
            {conclusion && (
              <div className="flex flex-col justify-center gap-1">
                <p style={smallCaps}>{doc.conclusion}</p>
                <p className="text-[10pt] leading-snug" style={{ textWrap: 'pretty' }}>
                  {conclusion.text}
                </p>
              </div>
            )}
          </section>
        )}

        {kpis.length > 0 && (
          <section className="print-avoid grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(kpis.length, 2), 4)}, minmax(0, 1fr))` }}>
            {kpis.map((r) => (
              <div key={r.key} className="px-2.5 py-1.5" style={{ border: `1px solid ${DOC.rule}`, borderTop: `3px solid ${DOC.blue}` }}>
                <p className="text-[8.5pt] font-semibold" style={{ color: DOC.muted }}>
                  {r.label}
                </p>
                <p className="text-[15pt] leading-tight font-bold tabular-nums" style={{ color: DOC.navy }}>
                  {val(r.key, r.format)}
                </p>
                {r.reference && (
                  <p className="text-[8pt]" style={{ color: DOC.muted }}>
                    {r.reference}
                  </p>
                )}
              </div>
            ))}
          </section>
        )}

        {figure && (
          <figure className={`flex flex-col gap-1.5 ${def.results.length > 0 ? 'print-avoid' : ''}`}>
            {def.figureCaption && (
              <figcaption className="text-[9pt]" style={{ color: DOC.ink }}>
                <b style={{ color: DOC.navy }}>{doc.figure}</b> {def.figureCaption}
              </figcaption>
            )}
            <div className="mx-auto w-full max-w-[400px]">{figure}</div>
          </figure>
        )}

        {notes.length > 0 && (
          <section className="flex flex-col gap-1">
            {notes.map((l, i) => (
              <Note key={i} tone={l.tone === 'warning' ? 'warning' : 'tip'}>
                {l.tone === 'warning' && <strong>{T.prefixes.warning}</strong>}
                {l.text}
              </Note>
            ))}
          </section>
        )}

        {(figure && def.figureCoversSections ? [] : (def.textSections ?? [])).map((sec, si) => (
          <section key={`${sec.title}${si}`}>
            <H2>{sec.title}</H2>
            <dl className="grid grid-cols-[minmax(0,30%)_minmax(0,1fr)] text-[9.5pt]" style={{ borderTop: `1px solid ${DOC.navy}` }}>
              {sec.rows.map((r, i) => (
                <div key={`${r.label}${i}`} className="contents">
                  <dt className="py-1.5 pr-3 font-semibold" style={{ color: DOC.ink, borderBottom: `1px solid ${DOC.hair}` }}>
                    {r.label}
                  </dt>
                  <dd className="py-1.5 whitespace-pre-wrap" style={{ borderBottom: `1px solid ${DOC.hair}` }}>
                    {r.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}

        {(leftColumn || def.results.length > 0) && (
          <section className={`grid gap-5 ${leftColumn && def.results.length > 0 ? 'grid-cols-[34%_minmax(0,1fr)]' : ''} ${def.results.length <= 16 && def.inputs.length <= 16 ? 'print-avoid' : ''}`}>
            {leftColumn && (
              <div className="flex flex-col gap-3">
                {def.inputs.length > 0 && (
                  <div>
                    <H2>{T.inputs}</H2>
                    <Rows rows={def.inputs.map((x) => ({ key: x.key, cells: [x.label, `${fmt(x.value, x.format, lang, true)}${x.note && x.note.length <= 12 ? ` ${x.note}` : ''}`] }))} />
                  </div>
                )}
                {table && annex && (
                  <p className="text-[8.5pt]" style={{ color: DOC.muted }}>
                    {doc.annexHint(table.rows.length)}
                  </p>
                )}
              </div>
            )}
            {def.results.length > 0 && (
              <div>
                <H2>{T.results}</H2>
                <Rows rows={def.results.map((r) => ({ key: r.key, strong: r.main, cells: [r.label, val(r.key, r.format), r.note ?? ''] }))} />
                {table && annex && !leftColumn && (
                  <p className="mt-1.5 text-[8.5pt]" style={{ color: DOC.muted }}>
                    {doc.annexHint(table.rows.length)}
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {table && !annex && (
          <section className={tableRows.length <= KEEP_WHOLE ? 'print-avoid' : ''}>
            <H2>{def.inputs.length > 0 ? doc.table : T.inputs}</H2>
            {dataGrid}
          </section>
        )}

        {def.notes.length > 0 && (
          <ul className="flex flex-col gap-0.5 pt-1.5 text-[8pt]" style={{ color: DOC.muted, borderTop: `1px solid ${DOC.hair}` }}>
            {def.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        )}

        {table && annex && (
          <section style={{ breakBefore: 'page' }}>
            <H2>{doc.annex}</H2>
            {dataGrid}
            {table.rows.length > MAX_ROWS && (
              <p className="mt-1 text-[8.5pt]" style={{ color: DOC.muted }}>
                … +{table.rows.length - MAX_ROWS}
              </p>
            )}
          </section>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Pinta el documento y abre el diálogo de imprimir (o guardar como PDF); al cerrarlo, avisa. */
export function PrintNow({ def, figure, onDone }: { def: SheetDef; figure?: ReactNode; onDone: () => void }) {
  useEffect(() => {
    const done = () => onDone();
    window.addEventListener('afterprint', done);
    // Un momento para que el navegador pinte el documento antes de imprimir.
    const id = window.setTimeout(() => {
      try {
        window.print();
      } catch {
        onDone();
      }
    }, 150);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('afterprint', done);
    };
  }, [onDone]);
  return <PrintDoc def={def} figure={figure} />;
}
