import fs from "fs";
import path from "path";
import { DATA_DIR, newId } from "../db";
import type { MemoryItem } from "../types";
import type { MemoryStore } from "./index";

// File-backed fallback so the app runs before sponsor keys are available.
const FILE = path.join(DATA_DIR, "memory.json");

type Row = MemoryItem & { scope: string };

function load(): Row[] {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return [];
  }
}

const words = (s: string) => new Set(s.toLowerCase().match(/[a-z]{4,}/g) ?? []);

export const localStore: MemoryStore = {
  name: "local file (no memory key set)",
  async add(scope, items) {
    const rows = load();
    for (const item of items) {
      rows.push({ ...item, id: newId(), scope, createdAt: new Date().toISOString() });
    }
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(rows, null, 2));
  },
  async list(scope, limit) {
    return load()
      .filter((r) => r.scope === scope)
      .reverse()
      .slice(0, limit);
  },
  async search(scope, query, limit) {
    const q = words(query);
    return load()
      .filter((r) => r.scope === scope)
      .map((r) => {
        const overlap = [...words(r.content)].filter((w) => q.has(w)).length;
        return { ...r, score: overlap };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  },
};
