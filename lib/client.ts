// Browser-side fetch helper for the JSON API.
export async function api<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

export const DIMENSION_LABELS: Record<string, string> = {
  empathy: "Empathy",
  naming_feelings: "Naming feelings",
  perspective_taking: "Seeing other views",
  self_regulation: "Calming down",
  fairness_sharing: "Fairness and sharing",
  conflict_resolution: "Solving conflicts",
  honesty: "Honesty",
  courage: "Courage",
  resilience: "Bouncing back",
  kindness: "Kindness",
  interests: "Interests",
  engagement: "Engagement",
};

export const KIND_LABELS: Record<string, string> = {
  parent_observation: "From parent",
  child_reasoning: "Child's reasoning",
  growth_signal: "Growth",
  preference: "Likes",
};

export const dimensionLabel = (d: string) => DIMENSION_LABELS[d] ?? d.replace(/_/g, " ");
