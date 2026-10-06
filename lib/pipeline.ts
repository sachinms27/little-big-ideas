import fs from "fs";
import path from "path";
import { db, newId } from "./db";
import { sceneImage } from "./images";
import { generateJson } from "./llm";
import { formatMemories, recall, remember } from "./memory";
import { mockExtraction, mockQuestions, mockStory } from "./mock";
import type {
  Child,
  ExtractionResult,
  GeneratedStory,
  MemoryItem,
  ParentAnswer,
  ParentQuestion,
  QuizResponse,
  Story,
} from "./types";

// Prompts are plain files under /prompts and are re-read on every request,
// so they can be edited while the app is running.
const prompt = (name: string) =>
  fs.readFileSync(path.join(process.cwd(), "prompts", `${name}.md`), "utf8");

const profile = (child: Child) => `Child: ${child.name}, age ${child.age}`;

const formatAnswers = (answers: ParentAnswer[]) =>
  answers.map((a) => `Q: ${a.question}\nA: ${a.answer || "(skipped)"}`).join("\n\n");

export async function parentQuestions(child: Child, idea: string) {
  const memoriesUsed = await recall(child.id, idea);
  const { questions } = await generateJson<{ questions: ParentQuestion[] }>(
    prompt("parent-questions"),
    `${profile(child)}\n\nParent's idea for today's story:\n${idea}\n\nLong-term memory for ${child.name}:\n${formatMemories(memoriesUsed)}`,
    () => mockQuestions(memoriesUsed),
  );
  return { questions, memoriesUsed };
}

async function extract(
  child: Child,
  source: "parent" | "child",
  payload: string,
  existing: MemoryItem[],
  storyId: string,
) {
  const result = await generateJson<ExtractionResult>(
    prompt("memory-extraction"),
    `source: ${source}\n${profile(child)}\n\nExisting memories:\n${formatMemories(existing)}\n\nSession:\n${payload}`,
    () => mockExtraction(child, source, payload),
  );
  const memories = (result.memories ?? []).map((m) => ({ ...m, storyId }));
  await remember(child.id, memories);
  return { ...result, memories };
}

export async function createStory(child: Child, idea: string, answers: ParentAnswer[]) {
  const id = newId();
  const memoriesUsed = await recall(child.id, idea);
  const earlier = db.stories(child.id).map((s) => `- ${s.title}`).join("\n") || "(none)";
  const parentInput = `Parent's idea for today's story:\n${idea}\n\nParent's answers:\n${formatAnswers(answers)}`;

  // The story is generated from memory as it stood before today; today's
  // parent input is written to memory in parallel.
  const [generated, parentMemory] = await Promise.all([
    generateJson<GeneratedStory>(
      prompt("story-and-quiz"),
      `${profile(child)}\n\n${parentInput}\n\nLong-term memory for ${child.name}:\n${formatMemories(memoriesUsed)}\n\nEarlier story titles:\n${earlier}`,
      () => mockStory(child, memoriesUsed),
    ),
    extract(child, "parent", parentInput, memoriesUsed, id),
  ]);

  const story: Story = {
    ...generated,
    id,
    childId: child.id,
    idea,
    parentAnswers: answers,
    memoriesUsed,
    memoriesWritten: parentMemory.memories,
    createdAt: new Date().toISOString(),
  };
  db.saveStory(story);
  // Warm the illustrations while the device is handed to the child.
  story.scenes.forEach((_, i) => void sceneImage(id, i));
  return story;
}

export async function submitQuiz(child: Child, story: Story, responses: QuizResponse[]) {
  const transcript = story.quiz
    .map((q) => {
      const r = responses.find((x) => x.questionId === q.id);
      const picked = q.options
        .filter((o) => r?.selected.includes(o.id))
        .map((o) => `"${o.text}" (signal: ${o.signal})`)
        .join("; ");
      const offered = q.options.map((o) => `"${o.text}"`).join(", ");
      return `Question (${q.dimension}): ${q.question}\nOptions offered: ${offered}\nChild picked: ${picked || "(nothing)"}\nChild's why: ${r?.why.trim() || "(left blank)"}`;
    })
    .join("\n\n");
  const payload = `Story: ${story.title}\nLesson: ${story.lesson}\n${story.scenes.map((s) => s.text).join(" ")}\n\n${transcript}`;

  const existing = await recall(child.id, `${story.idea} ${story.lesson}`);
  const result = await extract(child, "child", payload, existing, story.id);

  const updated: Story = {
    ...story,
    responses,
    kidFeedback: result.kidFeedback,
    parentSummary: result.parentSummary,
    memoriesWritten: [...story.memoriesWritten, ...result.memories],
    completedAt: new Date().toISOString(),
  };
  db.saveStory(updated);
  return updated;
}
