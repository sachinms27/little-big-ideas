"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, ErrorNote, Loading } from "@/components/ui";
import { api } from "@/lib/client";
import type { Child, QuizResponse, Story } from "@/lib/types";

const OPTION_COLORS = ["bg-sky", "bg-sun/70", "bg-lilac/60", "bg-teal/40"];

type Recognition = {
  lang: string;
  onresult: (e: { results: { 0: { transcript: string } }[] }) => void;
  onend: () => void;
  start: () => void;
};

function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

function SceneImage({ src }: { src: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="shimmer relative aspect-[4/3] w-full overflow-hidden rounded-3xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        onLoad={() => setLoaded(true)}
        className={`h-full w-full object-cover transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
      />
      {!loaded && (
        <p className="absolute inset-0 flex items-center justify-center font-display text-xl text-ink/50">
          Painting the picture...
        </p>
      )}
    </div>
  );
}

export default function KidPage() {
  const { storyId } = useParams<{ storyId: string }>();
  const [story, setStory] = useState<Story | null>(null);
  const [child, setChild] = useState<Child | null>(null);
  const [stage, setStage] = useState<"book" | "quiz" | "saving" | "done">("book");
  const [page, setPage] = useState(0);
  const [question, setQuestion] = useState(0);
  const [responses, setResponses] = useState<Record<string, QuizResponse>>({});
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const recognition = useRef<Recognition | null>(null);

  useEffect(() => {
    api<{ story: Story; child: Child }>(`/api/stories/${storyId}`)
      .then((res) => {
        setStory(res.story);
        setChild(res.child);
        if (res.story.completedAt) setStage("done");
      })
      .catch((e) => setError(e.message));
    return () => window.speechSynthesis?.cancel();
  }, [storyId]);

  if (error && !story) return <div className="p-8"><ErrorNote message={error} /></div>;
  if (!story) return <div className="mx-auto max-w-2xl p-8"><Loading label="Opening your story..." /></div>;

  const q = story.quiz[question];
  const current: QuizResponse = responses[q?.id] ?? { questionId: q?.id, selected: [], why: "" };
  const update = (patch: Partial<QuizResponse>) =>
    setResponses({ ...responses, [q.id]: { ...current, ...patch } });

  function toggle(optionId: string) {
    const selected = current.selected.includes(optionId)
      ? current.selected.filter((id) => id !== optionId)
      : [...current.selected, optionId];
    update({ selected });
  }

  function listen() {
    const w = window as unknown as Record<string, new () => Recognition>;
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return setError("Talking is not supported in this browser. Please type instead.");
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.onresult = (e) => update({ why: `${current.why} ${e.results[0][0].transcript}`.trim() });
    rec.onend = () => setListening(false);
    recognition.current = rec;
    setListening(true);
    rec.start();
  }

  async function finish() {
    setStage("saving");
    setError("");
    try {
      const updated = await api<Story>(`/api/stories/${storyId}/quiz`, {
        responses: story!.quiz.map(
          (item) => responses[item.id] ?? { questionId: item.id, selected: [], why: "" },
        ),
      });
      setStory(updated);
      setStage("done");
    } catch (err) {
      setError((err as Error).message);
      setStage("quiz");
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-5 py-6">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-coral">{story.title}</h1>
        <Link href="/" className="text-sm font-semibold text-ink/40">
          Exit
        </Link>
      </header>

      {stage === "book" && (
        <div key={page} className="pop flex flex-1 flex-col">
          <SceneImage src={`/api/stories/${story.id}/image/${page}`} />
          <p className="mt-6 font-display text-2xl leading-relaxed sm:text-3xl">
            {story.scenes[page].text}
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-8">
            <Button variant="ghost" onClick={() => setPage(page - 1)} disabled={page === 0}>
              Back
            </Button>
            <div className="flex flex-col items-center gap-2">
              <Button variant="ghost" onClick={() => speak(story.scenes[page].text)}>
                Read to me
              </Button>
              <div className="flex gap-1.5">
                {story.scenes.map((_, i) => (
                  <span key={i} className={`h-2.5 w-2.5 rounded-full ${i === page ? "bg-coral" : "bg-ink/15"}`} />
                ))}
              </div>
            </div>
            {page < story.scenes.length - 1 ? (
              <Button onClick={() => setPage(page + 1)}>Next</Button>
            ) : (
              <Button onClick={() => setStage("quiz")}>The End!</Button>
            )}
          </div>
        </div>
      )}

      {stage === "quiz" && q && (
        <div key={q.id} className="pop flex flex-1 flex-col">
          <p className="text-sm font-bold uppercase tracking-wide text-teal">
            Question {question + 1} of {story.quiz.length} · no wrong answers
          </p>
          <h2 className="mt-2 font-display text-3xl font-medium leading-snug">{q.question}</h2>
          <p className="mt-1 text-ink/60">Pick one or more.</p>

          <div className="mt-5 grid gap-3">
            {q.options.map((opt, i) => {
              const on = current.selected.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  onClick={() => toggle(opt.id)}
                  aria-pressed={on}
                  className={`rounded-2xl px-5 py-4 text-left font-display text-xl transition ${OPTION_COLORS[i % 4]} ${
                    on ? "scale-[1.02] ring-4 ring-coral" : "opacity-90 hover:opacity-100"
                  }`}
                >
                  {opt.text}
                </button>
              );
            })}
          </div>

          <label className="mt-6 font-display text-xl" htmlFor="why">
            Why did you pick that?
          </label>
          <div className="mt-2 flex gap-2">
            <textarea
              id="why"
              value={current.why}
              onChange={(e) => update({ why: e.target.value })}
              rows={2}
              placeholder="Tell me what you were thinking..."
              className="flex-1 rounded-2xl bg-white p-4 text-lg outline-none ring-2 ring-ink/10 focus:ring-sun"
            />
            <Button variant="ghost" onClick={listen} disabled={listening} className="self-stretch">
              {listening ? "Listening" : "Talk"}
            </Button>
          </div>
          {error && <ErrorNote message={error} />}

          <div className="mt-auto flex justify-between pt-8">
            <Button
              variant="ghost"
              onClick={() => (question === 0 ? setStage("book") : setQuestion(question - 1))}
            >
              Back
            </Button>
            {question < story.quiz.length - 1 ? (
              <Button onClick={() => setQuestion(question + 1)} disabled={!current.selected.length}>
                Next
              </Button>
            ) : (
              <Button onClick={finish} disabled={!current.selected.length}>
                All done!
              </Button>
            )}
          </div>
        </div>
      )}

      {stage === "saving" && <Loading label="Thinking about your answers..." />}

      {stage === "done" && (
        <div className="pop flex flex-1 flex-col items-center justify-center text-center">
          <div className="mb-6 h-28 w-28 rounded-full bg-sun shadow-[0_0_0_14px_#ffe9a8]" />
          <h2 className="font-display text-4xl font-semibold">
            Great thinking{child ? `, ${child.name}` : ""}!
          </h2>
          <p className="mt-4 max-w-md font-display text-2xl leading-relaxed text-ink/80">
            {story.kidFeedback}
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button
              variant="ghost"
              onClick={() => {
                setPage(0);
                setStage("book");
              }}
            >
              Read it again
            </Button>
            <Link href={`/insights/${story.childId}`}>
              <Button>Show a grown-up</Button>
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
