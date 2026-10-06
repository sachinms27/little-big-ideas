import { handle, requireChild } from "@/lib/api";
import { db } from "@/lib/db";

export const GET = (_req: Request, ctx: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const story = db.story((await ctx.params).id);
    if (!story) throw new Error("Story not found");
    return { story, child: requireChild(db.child(story.childId)) };
  });
