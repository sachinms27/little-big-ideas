"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, ErrorNote, Loading, MemoryList, Shell } from "@/components/ui";
import { api, dimensionLabel } from "@/lib/client";
import type { Child, MemoryItem, Story } from "@/lib/types";

type Insights = { child: Child; provider: string; memories: MemoryItem[]; stories: Story[] };

export default function InsightsPage() {
  const { childId } = useParams<{ childId: string }>();
  const [data, setData] = useState<Insights | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Insights>(`/api/memory?childId=${childId}`).then(setData).catch((e) => setError(e.message));
  }, [childId]);

  if (error) return <Shell back="/"><ErrorNote message={error} /></Shell>;
  if (!data) return <Shell back="/"><Loading label="Loading memory..." /></Shell>;

  const { child, memories, stories } = data;
  const byDimension = new Map<string, MemoryItem[]>();
  for (const m of memories) {
    byDimension.set(m.dimension, [...(byDimension.get(m.dimension) ?? []), m]);
  }
  const groups = [...byDimension.entries()].sort((a, b) => b[1].length - a[1].length);

  return (
    <Shell back="/">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-semibold">What we know about {child.name}</h1>
          <p className="mt-2 text-ink/70">
            {memories.length} memories across {stories.length}{" "}
            {stories.length === 1 ? "story" : "stories"} · stored in{" "}
            <span className="font-bold text-teal">{data.provider}</span>
          </p>
        </div>
        <Link href={`/parent/${child.id}`}>
          <Button>New story</Button>
        </Link>
      </div>

      <section className="space-y-4">
        {groups.length === 0 && (
          <Card>
            <p className="text-ink/70">
              Nothing remembered yet. Create a story and let {child.name} answer the quiz.
            </p>
          </Card>
        )}
        {groups.map(([dimension, items]) => (
          <Card key={dimension}>
            <h2 className="mb-3 font-display text-xl font-medium">
              {dimensionLabel(dimension)}{" "}
              <span className="text-sm font-normal text-ink/50">({items.length})</span>
            </h2>
            <MemoryList memories={items} empty="" />
          </Card>
        ))}
      </section>

      <h2 className="mb-4 mt-10 font-display text-2xl font-medium">Story timeline</h2>
      <section className="space-y-4">
        {stories.map((story) => (
          <Card key={story.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-ink/50">
                  {new Date(story.createdAt).toLocaleString()} ·{" "}
                  {story.completedAt ? "quiz complete" : "quiz not done yet"}
                </p>
                <h3 className="font-display text-2xl font-medium">{story.title}</h3>
                <p className="text-sm text-ink/60">Parent&apos;s idea: {story.idea}</p>
              </div>
              <Link href={`/kid/${story.id}`}>
                <Button variant="ghost">Open</Button>
              </Link>
            </div>

            {story.parentSummary && (
              <p className="mt-4 rounded-2xl bg-teal/10 px-4 py-3">{story.parentSummary}</p>
            )}

            <h4 className="mt-4 text-sm font-bold">
              How memory shaped it ({story.memoriesUsed.length} memories used)
            </h4>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink/80">
              {story.personalizationNotes.map((note, i) => (
                <li key={i}>{note}</li>
              ))}
            </ul>

            {story.responses && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-bold">
                  {child.name}&apos;s answers
                </summary>
                <div className="mt-2 space-y-3">
                  {story.quiz.map((q) => {
                    const r = story.responses?.find((x) => x.questionId === q.id);
                    const picked = q.options.filter((o) => r?.selected.includes(o.id));
                    return (
                      <div key={q.id} className="rounded-xl bg-cream px-4 py-3 text-sm">
                        <p className="font-bold">{q.question}</p>
                        <p className="text-xs text-ink/50">{q.whyThisQuestion}</p>
                        <p className="mt-1">Picked: {picked.map((o) => o.text).join(", ") || "nothing"}</p>
                        <p>Why: {r?.why || "(left blank)"}</p>
                      </div>
                    );
                  })}
                </div>
              </details>
            )}

            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-bold">
                New memories from this story ({story.memoriesWritten.length})
              </summary>
              <div className="mt-2">
                <MemoryList memories={story.memoriesWritten} empty="None." />
              </div>
            </details>
          </Card>
        ))}
      </section>
    </Shell>
  );
}
