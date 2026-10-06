import fs from "fs";
import path from "path";
import { DATA_DIR, db } from "./db";
import { generateText, llmConfig } from "./llm";

// Scene illustrations. Generated lazily per scene and cached on disk.
// Provider order: real image model if a key is set, else an LLM-drawn SVG,
// else a procedural placeholder. A kid never sees a broken image.

type Image = { data: Buffer; type: string };

const DIR = path.join(DATA_DIR, "images");
const inflight = new Map<string, Promise<Image>>();

function imageProvider() {
  const env = process.env;
  return (
    env.IMAGE_PROVIDER ||
    (env.OPENAI_API_KEY ? "openai" : env.GEMINI_API_KEY ? "gemini" : "svg")
  );
}

export const imageProviderName = () =>
  imageProvider() === "svg" && llmConfig().provider === "mock" ? "placeholder" : imageProvider();

async function openaiImage(prompt: string): Promise<Image> {
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.IMAGE_API_KEY || process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.IMAGE_MODEL || "gpt-image-1",
      prompt,
      size: "1024x1024",
    }),
  });
  if (!res.ok) throw new Error(`image ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return { data: Buffer.from(data.data[0].b64_json, "base64"), type: "image/png" };
}

async function geminiImage(prompt: string): Promise<Image> {
  const model = process.env.IMAGE_MODEL || "gemini-2.5-flash-image";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": process.env.IMAGE_API_KEY || process.env.GEMINI_API_KEY || "",
      },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    },
  );
  if (!res.ok) throw new Error(`image ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const parts = (data.candidates?.[0]?.content?.parts ?? []) as {
    inlineData?: { data: string; mimeType: string };
  }[];
  const inline = parts.find((p) => p.inlineData)?.inlineData;
  if (!inline) throw new Error("image: no image in response");
  return { data: Buffer.from(inline.data, "base64"), type: inline.mimeType };
}

async function svgImage(prompt: string): Promise<Image> {
  // Output tokens are the whole cost here, so the drawing is kept compact.
  const text = await generateText(
    "You are a children's picture-book illustrator who draws in SVG. Reply with ONE complete <svg> element, viewBox 0 0 800 600, and nothing else. Flat, bright, friendly shapes, rounded forms, big expressive eyes, a full background. Keep it compact: at most 70 shape elements, short path data, integer coordinates, no comments, no gradients or filters unless essential. No <text>, no <script>, no external references. You MUST finish with </svg>.",
    prompt,
    false,
    6000,
    process.env.IMAGE_LLM_MODEL,
    // Thinking roughly doubles the cost per picture but draws noticeably better scenes.
    process.env.IMAGE_LLM_THINKING !== "off",
  );
  const match = text.match(/<svg[\s\S]*<\/svg>/);
  if (!match) throw new Error("image: no svg in response");
  return { data: Buffer.from(match[0]), type: "image/svg+xml" };
}

const PALETTES = [
  ["#FFD9A0", "#FF9A76", "#7BC8A4"],
  ["#BDE4F4", "#8FB8ED", "#F7C8E0"],
  ["#FCE38A", "#F38181", "#95E1D3"],
  ["#D6C8FF", "#A0C4FF", "#FFD6A5"],
  ["#C1F0C8", "#74C69D", "#FFE8A3"],
];

function placeholder(index: number): Image {
  const [sky, sun, hill] = PALETTES[index % PALETTES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
<rect width="800" height="600" fill="${sky}"/>
<circle cx="${160 + index * 110}" cy="150" r="70" fill="${sun}"/>
<ellipse cx="220" cy="640" rx="460" ry="230" fill="${hill}"/>
<ellipse cx="640" cy="670" rx="420" ry="210" fill="${hill}" opacity="0.75"/>
<circle cx="400" cy="400" r="62" fill="#F28C38"/>
<circle cx="380" cy="390" r="8" fill="#2B2A4C"/><circle cx="420" cy="390" r="8" fill="#2B2A4C"/>
<path d="M382 420 Q400 436 418 420" stroke="#2B2A4C" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M352 352 L362 300 L392 344 Z M448 352 L438 300 L408 344 Z" fill="#F28C38"/>
</svg>`;
  return { data: Buffer.from(svg), type: "image/svg+xml" };
}

async function generate(storyId: string, index: number): Promise<Image> {
  const story = db.story(storyId);
  const scene = story?.scenes[index];
  if (!story || !scene) throw new Error("scene not found");
  const prompt = `${story.artStyle} Scene: ${scene.illustrationPrompt}. Children's picture-book illustration, warm and friendly, no text or letters in the image.`;
  const provider = imageProvider();
  try {
    let image: Image;
    if (provider === "openai") image = await openaiImage(prompt);
    else if (provider === "gemini") image = await geminiImage(prompt);
    else if (llmConfig().provider !== "mock") image = await svgImage(prompt);
    else return placeholder(index);
    fs.mkdirSync(DIR, { recursive: true });
    const ext = image.type === "image/svg+xml" ? "svg" : "png";
    fs.writeFileSync(path.join(DIR, `${storyId}-${index}.${ext}`), image.data);
    return image;
  } catch (err) {
    console.error("[ERROR] illustration failed, using placeholder:", err);
    return placeholder(index);
  }
}

export function sceneImage(storyId: string, index: number): Promise<Image> {
  for (const [ext, type] of [["png", "image/png"], ["svg", "image/svg+xml"]]) {
    const file = path.join(DIR, `${storyId}-${index}.${ext}`);
    if (fs.existsSync(file)) return Promise.resolve({ data: fs.readFileSync(file), type });
  }
  const key = `${storyId}-${index}`;
  let pending = inflight.get(key);
  if (!pending) {
    pending = generate(storyId, index);
    inflight.set(key, pending);
  }
  return pending;
}
