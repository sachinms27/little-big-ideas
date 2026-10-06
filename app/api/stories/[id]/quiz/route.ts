import { handle, requireChild } from "@/lib/api";
import { db } from "@/lib/db";
import { submitQuiz } from "@/lib/pipeline";

export const POST = (req: Request, ctx: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const story = db.story((await ctx.params).id);
    if (!story) throw new Error("Story not found");
    const { responses } = await req.json();
    return submitQuiz(requireChild(db.child(story.childId)), story, responses);
  });
