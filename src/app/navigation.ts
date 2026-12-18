import {
  BarChart3,
  BookOpen,
  CalendarRange,
  FolderKanban,
  Github,
  Inbox,
  Kanban,
  LayoutDashboard,
  ListChecks,
  Map,
  Settings,
  Workflow,
  Zap,
  BookMarked,
  Network,
  type LucideIcon,
} from 'lucide-react';

export type NavGroup = 'workspace' | 'project' | 'system';

export interface NavItem {
  path: string;
  label: string;
  en: string;
  icon: LucideIcon;
  group: NavGroup;
}

export const navigation: NavItem[] = [
  { path: '/', label: 'Inicio', en: 'Home', icon: LayoutDashboard, group: 'workspace' },
  { path: '/inbox', label: 'Bandeja', en: 'Inbox', icon: Inbox, group: 'workspace' },
  { path: '/projects', label: 'Proyectos', en: 'Projects', icon: FolderKanban, group: 'workspace' },
  { path: '/analytics', label: 'Estadísticas', en: 'Analytics', icon: BarChart3, group: 'workspace' },

  { path: '/project', label: 'Resumen', en: 'Overview', icon: Workflow, group: 'project' },
  { path: '/tasks', label: 'Tareas', en: 'Tasks', icon: ListChecks, group: 'project' },
  { path: '/boards', label: 'Tablero', en: 'Board', icon: Kanban, group: 'project' },
  { path: '/cycles', label: 'Ciclos y sprints', en: 'Cycles & sprints', icon: CalendarRange, group: 'project' },
  { path: '/roadmap', label: 'Roadmap', en: 'Roadmap', icon: Map, group: 'project' },
  { path: '/documents', label: 'Documentación', en: 'Documentation', icon: BookOpen, group: 'project' },
  { path: '/wiki', label: 'Wiki', en: 'Wiki', icon: BookMarked, group: 'project' },
  { path: '/architecture', label: 'Arquitectura', en: 'Architecture', icon: Network, group: 'project' },

  { path: '/integrations', label: 'GitHub', en: 'GitHub', icon: Github, group: 'system' },
  { path: '/automation', label: 'Automatizaciones', en: 'Automations', icon: Zap, group: 'system' },
  { path: '/settings', label: 'Configuración', en: 'Settings', icon: Settings, group: 'system' },
];
