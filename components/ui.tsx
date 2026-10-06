import Link from "next/link";
import type { MemoryItem } from "@/lib/types";
import { KIND_LABELS, dimensionLabel } from "@/lib/client";

export function Shell({ children, back }: { children: React.ReactNode; back?: string }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8">
      <header className="mb-8 flex items-center justify-between">
        <Link href="/" className="font-display text-2xl font-semibold text-coral">
          Little Big Ideas
        </Link>
        {back && (
          <Link href={back} className="text-sm font-semibold text-ink/60 hover:text-ink">
            Back
          </Link>
        )}
      </header>
      {children}
    </main>
  );
}

export function Button({
  className = "",
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) {
  const styles =
    variant === "primary"
      ? "bg-coral text-white shadow-[0_4px_0_#d95a3c] hover:brightness-105 active:translate-y-0.5 active:shadow-none"
      : "bg-white text-ink ring-2 ring-ink/10 hover:ring-ink/30";
  return (
    <button
      {...props}
      className={`rounded-2xl px-6 py-3 font-display text-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}
    />
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink/5 ${className}`}>{children}</div>;
}

export function Loading({ label }: { label: string }) {
  return (
    <Card className="flex flex-col items-center gap-4 py-14 text-center">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-sun border-t-coral" />
      <p className="font-display text-xl">{label}</p>
    </Card>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>;
}

const KIND_STYLES: Record<string, string> = {
  parent_observation: "bg-sky/60",
  child_reasoning: "bg-lilac/40",
  growth_signal: "bg-teal/25",
  preference: "bg-sun/40",
};

export function MemoryList({ memories, empty }: { memories: MemoryItem[]; empty: string }) {
  if (!memories.length) return <p className="text-sm text-ink/60">{empty}</p>;
  return (
    <ul className="space-y-2">
      {memories.map((m, i) => (
        <li key={m.id ?? i} className="rounded-xl bg-cream px-4 py-3 text-sm">
          <div className="mb-1 flex flex-wrap gap-2 text-xs font-bold">
            <span className={`rounded-full px-2 py-0.5 ${KIND_STYLES[m.kind] ?? "bg-ink/10"}`}>
              {KIND_LABELS[m.kind] ?? m.kind}
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-ink/70">{dimensionLabel(m.dimension)}</span>
          </div>
          {m.content}
        </li>
      ))}
    </ul>
  );
}
