import { handle, requireChild } from "@/lib/api";
import { db } from "@/lib/db";
import { createStory } from "@/lib/pipeline";

export const POST = (req: Request) =>
  handle(async () => {
    const { childId, idea, answers } = await req.json();
    return createStory(requireChild(db.child(childId)), idea, answers ?? []);
  });
