import { normalize } from './catalog';
import type { Memory } from './schema';
export function recall(prompt: string, memories: Memory[]) {
  const words = [...new Set(normalize(prompt).match(/[a-z0-9]{3,}/g) || [])];
  return memories
    .map((m) => ({
      m,
      score:
        (m.pinned ? 2 : 0) +
        words.reduce((s, w) => s + (normalize(m.title + ' ' + m.content).includes(w) ? 1 : 0), 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.m);
}
