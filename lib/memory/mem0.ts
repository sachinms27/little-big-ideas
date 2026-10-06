import type { MemoryItem, MemoryKind } from "../types";
import type { MemoryStore } from "./index";

// Mem0 platform (https://docs.mem0.ai/api-reference). Each child is a user_id.
const base = () => (process.env.MEM0_API_URL || "https://api.mem0.ai").replace(/\/$/, "");

async function call(path: string, body: unknown) {
  const res = await fetch(`${base()}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      authorization: `Token ${process.env.MEM0_API_KEY || ""}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`mem0 ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

type Mem0Memory = {
  id: string;
  memory: string;
  metadata?: Record<string, string> | null;
  created_at?: string;
  score?: number;
};

const toItem = (m: Mem0Memory): MemoryItem => ({
  id: m.id,
  content: m.memory,
  kind: (m.metadata?.kind as MemoryKind) || "child_reasoning",
  dimension: m.metadata?.dimension || "general",
  storyId: m.metadata?.storyId,
  createdAt: m.created_at,
  score: m.score,
});

export const mem0Store: MemoryStore = {
  name: "Mem0",
  async add(scope, items) {
    await Promise.all(
      items.map((item) =>
        call("/v3/memories/add/", {
          messages: [{ role: "user", content: item.content }],
          user_id: scope,
          metadata: {
            kind: item.kind,
            dimension: item.dimension,
            storyId: item.storyId ?? "",
          },
          // We run our own extraction prompt, so store the observation as-is.
          infer: false,
        }),
      ),
    );
  },
  async list(scope, limit) {
    const data = await call(`/v3/memories/?page=1&page_size=${limit}`, {
      filters: { user_id: scope },
    });
    return ((data.results as Mem0Memory[]) ?? []).map(toItem);
  },
  async search(scope, query, limit) {
    const data = await call("/v3/memories/search/", {
      query,
      filters: { user_id: scope },
      top_k: limit,
    });
    return ((data.results as Mem0Memory[]) ?? []).map(toItem);
  },
};
