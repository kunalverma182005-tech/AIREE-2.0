import {
  LayoutDashboard,
  MessageSquareCode,
  Activity,
  Workflow,
  CalendarDays,
  BellRing,
  BrainCircuit,
  History,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import type { PageId } from '../../types/airee';

export interface NavItem {
  id: PageId;
  label: string;
  shortDesc: string;
  icon: LucideIcon;
  group: 'Core' | 'Agentics' | 'Workspace' | 'Memory' | 'System';
  integration: 'live' | 'partial' | 'pending';
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'command-center',
    label: 'Command Center',
    shortDesc: 'Core telemetry & quick dispatch',
    icon: LayoutDashboard,
    group: 'Core',
    integration: 'live',
  },
  {
    id: 'chat',
    label: 'AI Chat',
    shortDesc: 'Live LangGraph agent dialogue',
    icon: MessageSquareCode,
    group: 'Core',
    integration: 'live',
  },
  {
    id: 'agent-activity',
    label: 'Agent Activity',
    shortDesc: 'HTTP trace & 11-tool registry',
    icon: Activity,
    group: 'Agentics',
    integration: 'partial',
  },
  {
    id: 'task-execution',
    label: 'Task Execution',
    shortDesc: 'Multi-step pipeline monitor',
    icon: Workflow,
    group: 'Agentics',
    integration: 'partial',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    shortDesc: 'SQLite event schedule',
    icon: CalendarDays,
    group: 'Workspace',
    integration: 'pending',
  },
  {
    id: 'reminders',
    label: 'Reminders',
    shortDesc: 'SQLite reminders manager',
    icon: BellRing,
    group: 'Workspace',
    integration: 'pending',
  },
  {
    id: 'memory',
    label: 'Memory Explorer',
    shortDesc: 'ChromaDB semantic vectors',
    icon: BrainCircuit,
    group: 'Memory',
    integration: 'pending',
  },
  {
    id: 'history',
    label: 'Conversation History',
    shortDesc: 'SQLite transcripts & session log',
    icon: History,
    group: 'Memory',
    integration: 'partial',
  },
  {
    id: 'settings',
    label: 'Settings',
    shortDesc: 'Endpoint URL & 3D preferences',
    icon: Settings,
    group: 'System',
    integration: 'live',
  },
];

export const NAV_GROUPS: Array<NavItem['group']> = [
  'Core',
  'Agentics',
  'Workspace',
  'Memory',
  'System',
];
