import { z } from 'zod';
import { PROVIDERS } from './catalog';
export const providerSchema = z.enum(PROVIDERS);
export const assignmentSchema = z.object({
  provider: providerSchema,
  model: z.string().max(160).default(''),
});
export const customAgentSchema = z.object({
  id: z.string().regex(/^custom-[a-z0-9-]{1,50}$/),
  name: z.string().min(1).max(40),
  role: z.string().min(1).max(70),
  description: z.string().max(300),
  color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  group: z.literal('Personalizados'),
  instruction: z.string().min(10).max(4000),
  keywords: z.array(z.string().min(1).max(50)).max(20),
});
export const memorySchema = z.object({
  id: z.string().max(100),
  title: z.string().min(1).max(120),
  content: z.string().min(1).max(20000),
  pinned: z.boolean(),
  createdAt: z.string().max(40),
});
export type Memory = z.infer<typeof memorySchema>;
export const runSchema = z.object({
  prompt: z.string().trim().min(1).max(20000),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(30000) }))
    .max(16)
    .default([]),
  provider: providerSchema.default('demo'),
  model: z.string().max(160).default(''),
  mode: z.enum(['team', 'chat']).default('team'),
  selected: z.array(z.string().max(60)).max(3).default([]),
  assignments: z.record(z.string(), assignmentSchema).default({}),
  customAgents: z.array(customAgentSchema).max(20).default([]),
  memories: z.array(memorySchema).max(100).default([]),
  useMemory: z.boolean().default(true),
});
export type RunInput = z.infer<typeof runSchema>;
export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  runId?: string;
};
export type Session = { id: string; title: string; messages: Message[]; createdAt: string };
export type Step = {
  id: string;
  agentId: string;
  status: 'waiting' | 'running' | 'complete' | 'error' | 'cancelled';
  output?: string;
  durationMs?: number;
  provider?: string;
  model?: string;
  error?: string;
};
export type Run = {
  id: string;
  prompt: string;
  status: 'running' | 'complete' | 'error' | 'cancelled';
  startedAt: string;
  steps: Step[];
  durationMs?: number;
  memoryIds: string[];
  error?: string;
  demo: boolean;
};
export type RunEvent =
  | { type: 'start'; runId: string; steps: Step[]; memoryIds: string[] }
  | { type: 'step'; step: Step }
  | { type: 'token'; token: string }
  | { type: 'complete'; durationMs: number }
  | { type: 'error'; error: string };
export const imageSchema = z.object({
  prompt: z.string().trim().min(1).max(8000),
  style: z.string().max(200).default(''),
  size: z.enum(['1024x1024', '1536x1024', '1024x1536']).default('1024x1024'),
  quality: z.enum(['low', 'medium', 'high']).default('medium'),
  background: z.enum(['opaque', 'transparent']).default('opaque'),
});
export type ImageItem = {
  id: string;
  prompt: string;
  style: string;
  dataUrl: string;
  engine: string;
  createdAt: string;
  size: string;
  seed?: number;
};
