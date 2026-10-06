import { handle, requireChild } from "@/lib/api";
import { db } from "@/lib/db";
import { allMemories, memoryStore } from "@/lib/memory";

export const GET = (req: Request) =>
  handle(async () => {
    const childId = new URL(req.url).searchParams.get("childId") ?? "";
    const child = requireChild(db.child(childId));
    return {
      child,
      provider: memoryStore().name,
      memories: await allMemories(child.id),
      stories: db.stories(child.id),
    };
  });
