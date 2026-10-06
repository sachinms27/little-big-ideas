import fs from "fs";
import path from "path";
import type { Child, Story } from "./types";

// App state (children, stories) lives in a local JSON file. Everything the
// system *learns* about a child lives in the memory layer, not here.
export const DATA_DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "db.json");

type Db = { children: Child[]; stories: Story[] };

function load(): Db {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return { children: [], stories: [] };
  }
}

function save(data: Db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

export function newId() {
  return crypto.randomUUID().slice(0, 8);
}

export const db = {
  children: () => load().children,
  child: (id: string) => load().children.find((c) => c.id === id),
  addChild(name: string, age: number): Child {
    const data = load();
    const child = { id: newId(), name, age, createdAt: new Date().toISOString() };
    data.children.push(child);
    save(data);
    return child;
  },
  stories: (childId: string) =>
    load()
      .stories.filter((s) => s.childId === childId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  story: (id: string) => load().stories.find((s) => s.id === id),
  saveStory(story: Story) {
    const data = load();
    const i = data.stories.findIndex((s) => s.id === story.id);
    if (i >= 0) data.stories[i] = story;
    else data.stories.push(story);
    save(data);
  },
};
