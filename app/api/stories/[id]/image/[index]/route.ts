import { sceneImage } from "@/lib/images";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string; index: string }> },
) {
  const { id, index } = await ctx.params;
  try {
    const image = await sceneImage(id, Number(index));
    return new Response(new Uint8Array(image.data), {
      headers: { "content-type": image.type, "cache-control": "private, max-age=3600" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
