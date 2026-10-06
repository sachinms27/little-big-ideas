"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Card, ErrorNote, Shell } from "@/components/ui";
import { api } from "@/lib/client";
import type { Child } from "@/lib/types";

type ChildRow = Child & { storyCount: number; latestStoryId?: string };
type Status = { llm: string; llmMock: boolean; memory: string; images: string };

export default function Home() {
  const [children, setChildren] = useState<ChildRow[] | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [name, setName] = useState("");
  const [age, setAge] = useState("6");
  const [error, setError] = useState("");

  const refresh = () => api<ChildRow[]>("/api/children").then(setChildren).catch((e) => setError(e.message));

  useEffect(() => {
    refresh();
    api<Status>("/api/status").then(setStatus).catch(() => {});
  }, []);

  async function addChild(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/children", { name, age: Number(age) });
      setName("");
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <Shell>
      <section className="mb-8">
        <h1 className="font-display text-4xl font-semibold leading-tight">
          Stories that grow with your child
        </h1>
        <p className="mt-3 max-w-xl text-lg text-ink/70">
          Tell us about today. We write a picture story about feelings and choices, listen to how
          your child thinks about it, and remember, so tomorrow&apos;s story fits even better.
        </p>
      </section>

      {status?.llmMock && (
        <p className="mb-6 rounded-xl bg-sun/40 px-4 py-3 text-sm font-semibold">
          Demo mode: no LLM key is set, so stories use canned text. Add a key to .env.local and
          restart.
        </p>
      )}

      <div className="space-y-4">
        {children?.map((child) => (
          <Card key={child.id} className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-medium">{child.name}</h2>
              <p className="text-sm text-ink/60">
                Age {child.age} · {child.storyCount} {child.storyCount === 1 ? "story" : "stories"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/parent/${child.id}`}>
                <Button>New story</Button>
              </Link>
              {child.latestStoryId && (
                <Link href={`/kid/${child.latestStoryId}`}>
                  <Button variant="ghost">Read latest</Button>
                </Link>
              )}
              <Link href={`/insights/${child.id}`}>
                <Button variant="ghost">Insights</Button>
              </Link>
            </div>
          </Card>
        ))}

        <Card>
          <h2 className="mb-3 font-display text-xl font-medium">
            {children?.length ? "Add another child" : "Start by adding your child"}
          </h2>
          <form onSubmit={addChild} className="flex flex-wrap gap-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="First name"
              className="min-w-40 flex-1 rounded-xl bg-cream px-4 py-3 outline-none ring-2 ring-transparent focus:ring-sun"
            />
            <select
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="rounded-xl bg-cream px-4 py-3 outline-none"
              aria-label="Age"
            >
              {[3, 4, 5, 6, 7, 8, 9, 10].map((a) => (
                <option key={a} value={a}>
                  Age {a}
                </option>
              ))}
            </select>
            <Button type="submit" disabled={!name.trim()}>
              Add
            </Button>
          </form>
          {error && <ErrorNote message={error} />}
        </Card>
      </div>

      {status && (
        <p className="mt-8 text-xs text-ink/50">
          Memory layer: {status.memory} · Text: {status.llm} · Illustrations: {status.images}
        </p>
      )}
    </Shell>
  );
}
