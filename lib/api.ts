import { NextResponse } from "next/server";

// Route handler wrapper: JSON out, readable error message on failure.
export async function handle<T>(fn: () => Promise<T> | T) {
  try {
    return NextResponse.json(await fn());
  } catch (err) {
    console.error("[ERROR]", err);
    const message = err instanceof Error ? err.message : "Something went wrong";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export function requireChild<T>(child: T | undefined): T {
  if (!child) throw new Error("Child not found");
  return child;
}
