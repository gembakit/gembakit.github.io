import type { ToolDef } from './types';
import { dpmoTool } from './dpmo';
import { fpyTool } from './fpy';
import { taktTool } from './takt';
import { oeeTool } from './oee';
import { kanbanTool } from './kanban';
import { roiTool } from './roi';
import { descriptivaTool } from './descriptiva';
import { paretoTool } from './pareto';
import { corridaTool } from './corrida';
import { capacidadTool } from './capacidad';
import { cartasTool } from './cartas';
import { porquesTool } from './porques';
import { espinaTool } from './espina';
import { a3Tool } from './a3';
import { kaizenTool } from './kaizen';
import { planControlTool } from './plancontrol';
import { accionesTool } from './acciones';
import { cronometroTool } from './cronometro';
import { conteoTool } from './conteo';
import { desperdiciosTool } from './desperdicios';
import { auditoria5sTool } from './auditoria5s';

// Registro central de herramientas (CLAUDE.md, arquitectura).
// Cada herramienta vive en su carpeta y se añade aquí; los grupos del Inicio
// se construyen a partir de esta lista, en este orden.
export const TOOLS: readonly ToolDef[] = [cronometroTool, conteoTool, desperdiciosTool, auditoria5sTool, oeeTool, fpyTool, taktTool, capacidadTool, dpmoTool, paretoTool, corridaTool, cartasTool, descriptivaTool, porquesTool, espinaTool, accionesTool, planControlTool, a3Tool, kaizenTool, roiTool, kanbanTool];

export function findTool(id: string): ToolDef | undefined {
  return TOOLS.find((t) => t.id === id);
}

/** Ruta de la presentación de una herramienta (la pantalla de antes de «Empezar»). */
export function introPath(id: string | undefined): string {
  const tool = id ? findTool(id) : undefined;
  return tool ? `/inicio/${tool.category}/${tool.id}` : '/inicio';
}
