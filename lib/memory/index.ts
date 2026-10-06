import type { MemoryItem } from "../types";
import { localStore } from "./local";
import { mem0Store } from "./mem0";

export interface MemoryStore {
  name: string;
  add(scope: string, items: MemoryItem[]): Promise<void>;
  list(scope: string, limit: number): Promise<MemoryItem[]>;
  search(scope: string, query: string, limit: number): Promise<MemoryItem[]>;
}

export function memoryStore(): MemoryStore {
  const provider =
    process.env.MEMORY_PROVIDER ||
    (process.env.MEM0_API_KEY ? "mem0" : "local");
  if (provider === "mem0") return mem0Store;
  return localStore;
}

const scopeFor = (childId: string) => `child-${childId}`;

export async function remember(childId: string, items: MemoryItem[]) {
  if (items.length) await memoryStore().add(scopeFor(childId), items);
}

export function allMemories(childId: string, limit = 100) {
  return memoryStore().list(scopeFor(childId), limit);
}

// What we hand to the LLM: memories most relevant to today's idea first,
// then the most recent ones, de-duplicated.
export async function recall(childId: string, query: string, limit = 24) {
  const store = memoryStore();
  const scope = scopeFor(childId);
  const [relevant, recent] = await Promise.all([
    store.search(scope, query, 8).catch(() => [] as MemoryItem[]),
    store.list(scope, limit),
  ]);
  const seen = new Set<string>();
  return [...relevant, ...recent]
    .filter((m) => {
      const key = m.id ?? m.content;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

export function formatMemories(memories: MemoryItem[]) {
  if (!memories.length) return "(none yet - this is the first session for this child)";
  return memories
    .map((m) => {
      const date = m.createdAt ? ` (${m.createdAt.slice(0, 10)})` : "";
      return `- [${m.kind} / ${m.dimension}] ${m.content}${date}`;
    })
    .join("\n");
}
