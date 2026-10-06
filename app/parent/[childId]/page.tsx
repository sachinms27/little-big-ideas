"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, ErrorNote, Loading, MemoryList, Shell } from "@/components/ui";
import { api } from "@/lib/client";
import type { Child, MemoryItem, ParentQuestion, Story } from "@/lib/types";

const EXAMPLES = [
  "Had a hard time sharing toys at the park today",
  "Was nervous about the first day of swim class",
  "Got upset after losing a board game",
  "Told a small fib about brushing teeth",
];

type Step = "idea" | "asking" | "questions" | "writing" | "done";

export default function ParentPage() {
  const { childId } = useParams<{ childId: string }>();
  const [child, setChild] = useState<Child | null>(null);
  const [step, setStep] = useState<Step>("idea");
  const [idea, setIdea] = useState("");
  const [questions, setQuestions] = useState<ParentQuestion[]>([]);
  const [memoriesUsed, setMemoriesUsed] = useState<MemoryItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [story, setStory] = useState<Story | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Child[]>("/api/children").then((all) => setChild(all.find((c) => c.id === childId) ?? null));
  }, [childId]);

  async function askQuestions() {
    setError("");
    setStep("asking");
    try {
      const res = await api<{ questions: ParentQuestion[]; memoriesUsed: MemoryItem[] }>(
        "/api/parent-questions",
        { childId, idea },
      );
      setQuestions(res.questions);
      setMemoriesUsed(res.memoriesUsed);
      setStep("questions");
    } catch (err) {
      setError((err as Error).message);
      setStep("idea");
    }
  }

  async function writeStory() {
    setError("");
    setStep("writing");
    try {
      const created = await api<Story>("/api/stories", {
        childId,
        idea,
        answers: questions.map((q) => ({ question: q.question, answer: answers[q.id] ?? "" })),
      });
      setStory(created);
      setStep("done");
    } catch (err) {
      setError((err as Error).message);
      setStep("questions");
    }
  }

  const name = child?.name ?? "your child";

  return (
    <Shell back="/">
      {step === "idea" && (
        <Card>
          <h1 className="font-display text-3xl font-medium">What should today&apos;s story be about?</h1>
          <p className="mt-2 text-ink/70">
            Something that happened, a feeling {name} is working through, or a lesson you&apos;d like
            to explore together.
          </p>
          <textarea
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            rows={4}
            placeholder={`What did you notice about ${name} today?`}
            className="mt-4 w-full rounded-2xl bg-cream p-4 text-lg outline-none ring-2 ring-transparent focus:ring-sun"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => setIdea(ex)}
                className="rounded-full bg-sky/50 px-3 py-1.5 text-sm font-semibold hover:bg-sky"
              >
                {ex}
              </button>
            ))}
          </div>
          <div className="mt-6 flex justify-end">
            <Button onClick={askQuestions} disabled={idea.trim().length < 5}>
              Next
            </Button>
          </div>
          {error && <ErrorNote message={error} />}
        </Card>
      )}

      {step === "asking" && <Loading label={`Remembering what we know about ${name}...`} />}

      {step === "questions" && (
        <div className="space-y-4">
          <Card>
            <h1 className="font-display text-3xl font-medium">A few quick questions</h1>
            <p className="mt-2 text-ink/70">
              Tap an answer or type your own. These make the story fit {name}.
            </p>
            {memoriesUsed.length > 0 && (
              <details className="mt-4 rounded-2xl bg-teal/10 px-4 py-3">
                <summary className="cursor-pointer text-sm font-bold text-teal">
                  Using {memoriesUsed.length} things we remember about {name}
                </summary>
                <div className="mt-3">
                  <MemoryList memories={memoriesUsed} empty="" />
                </div>
              </details>
            )}
          </Card>

          {questions.map((q) => (
            <Card key={q.id}>
              <h2 className="font-display text-xl font-medium">{q.question}</h2>
              <p className="mt-1 text-sm text-ink/55">{q.whyAsking}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {q.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setAnswers({ ...answers, [q.id]: opt })}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      answers[q.id] === opt ? "bg-teal text-white" : "bg-cream hover:bg-sun/50"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <input
                value={answers[q.id] ?? ""}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                placeholder="Or say it in your own words"
                className="mt-3 w-full rounded-xl bg-cream px-4 py-3 outline-none ring-2 ring-transparent focus:ring-sun"
              />
            </Card>
          ))}

          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setStep("idea")}>
              Back
            </Button>
            <Button onClick={writeStory}>Write the story</Button>
          </div>
          {error && <ErrorNote message={error} />}
        </div>
      )}

      {step === "writing" && <Loading label={`Writing a story just for ${name}...`} />}

      {step === "done" && story && (
        <div className="space-y-4">
          <Card className="pop">
            <p className="text-sm font-bold uppercase tracking-wide text-teal">Story ready</p>
            <h1 className="mt-1 font-display text-4xl font-semibold">{story.title}</h1>
            <p className="mt-2 text-lg text-ink/70">{story.lesson}</p>
            <div className="mt-6">
              <Link href={`/kid/${story.id}`}>
                <Button className="w-full text-xl">Hand it to {name}</Button>
              </Link>
            </div>
          </Card>

          <Card>
            <h2 className="font-display text-xl font-medium">How this story was personalized</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-ink/80">
              {story.personalizationNotes.map((note, i) => (
                <li key={i}>{note}</li>
              ))}
            </ul>
          </Card>

          <Card>
            <h2 className="mb-3 font-display text-xl font-medium">
              Memory used ({story.memoriesUsed.length})
            </h2>
            <MemoryList
              memories={story.memoriesUsed}
              empty={`Nothing yet. This is ${name}'s first story, so memory starts today.`}
            />
          </Card>

          <Card>
            <h2 className="mb-3 font-display text-xl font-medium">
              Saved to memory from your answers ({story.memoriesWritten.length})
            </h2>
            <MemoryList memories={story.memoriesWritten} empty="Nothing new was saved." />
          </Card>
        </div>
      )}
    </Shell>
  );
}
