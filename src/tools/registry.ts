import type { ToolDef } from './types';
import { needsPath } from '../app/router';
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
// Cada herramienta vive en su carpeta y se añade aquí; los grupos de
// «¿Qué necesitas?» se construyen a partir de esta lista, en este orden.
export const TOOLS: readonly ToolDef[] = [cronometroTool, conteoTool, desperdiciosTool, auditoria5sTool, oeeTool, fpyTool, taktTool, capacidadTool, dpmoTool, paretoTool, corridaTool, cartasTool, descriptivaTool, porquesTool, espinaTool, accionesTool, planControlTool, a3Tool, kaizenTool, roiTool, kanbanTool];

export function findTool(id: string): ToolDef | undefined {
  return TOOLS.find((t) => t.id === id);
}

/** Ruta de la presentación de una herramienta (la pantalla de antes de «Empezar»), suelta o dentro de un proyecto. */
export function introPath(id: string | undefined, projectId: string | null = null): string {
  const tool = id ? findTool(id) : undefined;
  return tool ? `${needsPath(projectId, tool.category)}/${tool.id}` : needsPath(projectId);
}
