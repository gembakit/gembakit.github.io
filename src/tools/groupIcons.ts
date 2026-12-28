import { CircleCheckBig, Gauge, GitBranch, SearchCheck, Timer, type LucideIcon } from 'lucide-react';
import type { Category } from './types';

/** Icono de cada uno de los cinco grupos de herramientas. */
export const GROUP_ICONS: Record<Category, LucideIcon> = { datos: Timer, vamos: Gauge, donde: SearchCheck, causa: GitBranch, actuar: CircleCheckBig };
