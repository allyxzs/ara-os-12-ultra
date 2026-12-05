import { z } from 'zod';
import {
  appearanceSchema,
  defaultAppearance,
  THEMES,
  type Appearance,
  type ThemeMode,
} from './appearance';
import {
  assignmentSchema,
  customAgentSchema,
  memorySchema,
  type Session,
  type Memory,
  type Run,
  type ImageItem,
} from './schema';
import { type Agent, type Provider } from './catalog';
export type Workspace = {
  version: 1;
  sessions: Session[];
  activeId: string;
  memories: Memory[];
  runs: Run[];
  customAgents: Agent[];
  assignments: Record<string, { provider: Provider; model: string }>;
  provider: Provider;
  model: string;
  theme: ThemeMode;
  appearance: Appearance;
  useMemory: boolean;
};
export const emptyWorkspace: Workspace = {
  version: 1,
  sessions: [],
  activeId: '',
  memories: [],
  runs: [],
  customAgents: [],
  assignments: {},
  provider: 'demo',
  model: '',
  theme: 'dark',
  appearance: defaultAppearance(),
  useMemory: true,
};
const message = z.object({
  id: z.string().max(100),
  role: z.enum(['user', 'assistant']),
  content: z.string().max(100000),
  createdAt: z.string().max(40),
  runId: z.string().max(100).optional(),
});
const step = z.object({
  id: z.string().max(100),
  agentId: z.string().max(100),
  status: z.enum(['waiting', 'running', 'complete', 'error', 'cancelled']),
  output: z.string().max(100000).optional(),
  durationMs: z.number().nonnegative().optional(),
  provider: z.string().max(100).optional(),
  model: z.string().max(200).optional(),
  error: z.string().max(1000).optional(),
});
const schema = z.object({
  version: z.literal(1),
  sessions: z
    .array(
      z.object({
        id: z.string().max(100),
        title: z.string().max(120),
        messages: z.array(message).max(200),
        createdAt: z.string().max(40),
      }),
    )
    .max(50),
  activeId: z.string().max(100),
  memories: z.array(memorySchema).max(100),
  runs: z
    .array(
      z.object({
        id: z.string().max(100),
        prompt: z.string().max(20000),
        status: z.enum(['running', 'complete', 'error', 'cancelled']),
        startedAt: z.string().max(40),
        steps: z.array(step).max(10),
        durationMs: z.number().optional(),
        memoryIds: z.array(z.string()).max(4),
        error: z.string().max(1000).optional(),
        demo: z.boolean(),
      }),
    )
    .max(30),
  customAgents: z.array(customAgentSchema).max(20),
  assignments: z.record(z.string(), assignmentSchema),
  provider: assignmentSchema.shape.provider,
  model: z.string().max(160),
  theme: z.enum(THEMES),
  appearance: appearanceSchema,
  useMemory: z.boolean(),
});
export function parseWorkspace(data: unknown): Workspace {
  const w = schema.parse(data);
  if (new Set(w.sessions.map((s) => s.id)).size !== w.sessions.length)
    throw new Error('IDs de conversas duplicados.');
  return {
    ...w,
    runs: w.runs.map((r) =>
      r.status === 'running'
        ? {
            ...r,
            status: 'cancelled',
            error: 'A sessão foi encerrada antes da conclusão.',
            steps: r.steps.map((s) =>
              s.status === 'running' || s.status === 'waiting' ? { ...s, status: 'cancelled' } : s,
            ),
          }
        : r,
    ),
  };
}
export function migrateLegacy(data: unknown): Workspace {
  const legacy = z
    .object({
      state: z.object({
        sessions: z
          .array(
            z.object({
              id: z.string(),
              title: z.string(),
              createdAt: z.string(),
              messages: z.array(
                message.omit({ createdAt: true }).extend({
                  createdAt: z.string().max(40).optional(),
                  timestamp: z.string().max(40).optional(),
                }),
              ),
            }),
          )
          .max(50),
        memories: z.array(memorySchema).max(100).default([]),
      }),
    })
    .parse(data);
  return parseWorkspace({
    ...emptyWorkspace,
    sessions: legacy.state.sessions.map((session) => ({
      ...session,
      messages: session.messages.map(({ timestamp, ...m }) => ({
        ...m,
        createdAt: m.createdAt || timestamp || session.createdAt,
      })),
    })),
    activeId: legacy.state.sessions[0]?.id || '',
    memories: legacy.state.memories,
  });
}
const key = 'ara-os-12-ultra-v1';
export function loadWorkspace(): Workspace {
  const raw = localStorage.getItem(key);
  return raw ? parseWorkspace(JSON.parse(raw)) : emptyWorkspace;
}
export function saveWorkspace(w: Workspace) {
  localStorage.setItem(key, JSON.stringify(w));
}
export function download(filename: string, content: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function db() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open('ara-ultra-gallery', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('images', { keyPath: 'id' });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export async function imageStore(
  action: 'list' | 'put' | 'delete',
  item?: ImageItem | string,
): Promise<ImageItem[]> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction('images', action === 'list' ? 'readonly' : 'readwrite'),
      s = tx.objectStore('images');
    const req =
      action === 'list' ? s.getAll() : action === 'put' ? s.put(item) : s.delete(item as string);
    let result: ImageItem[] = [];
    req.onsuccess = () => {
      if (action === 'list') result = req.result as ImageItem[];
    };
    tx.oncomplete = () => {
      d.close();
      resolve(result.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    };
    tx.onerror = () => {
      d.close();
      reject(tx.error);
    };
    tx.onabort = () => {
      d.close();
      reject(tx.error);
    };
  });
}
