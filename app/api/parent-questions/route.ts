import { handle, requireChild } from "@/lib/api";
import { db } from "@/lib/db";
import { parentQuestions } from "@/lib/pipeline";

export const POST = (req: Request) =>
  handle(async () => {
    const { childId, idea } = await req.json();
    return parentQuestions(requireChild(db.child(childId)), idea);
  });
