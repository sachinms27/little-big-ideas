import { handle } from "@/lib/api";
import { db } from "@/lib/db";

export const GET = () =>
  handle(() =>
    db.children().map((child) => {
      const stories = db.stories(child.id);
      return { ...child, storyCount: stories.length, latestStoryId: stories[0]?.id };
    }),
  );

export const POST = (req: Request) =>
  handle(async () => {
    const { name, age } = await req.json();
    if (!name?.trim()) throw new Error("Name is required");
    return db.addChild(name.trim(), Number(age) || 6);
  });
