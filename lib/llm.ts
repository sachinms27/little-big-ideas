// Text generation. Provider is picked from env so sponsor keys can be dropped
// in without code changes. With no key at all we run in mock mode.

export type LlmProvider = "anthropic" | "openai" | "gemini" | "mock";

const DEFAULTS: Record<Exclude<LlmProvider, "mock">, { model: string; baseUrl: string }> = {
  anthropic: { model: "claude-sonnet-5-5", baseUrl: "https://api.anthropic.com" },
  openai: { model: "gpt-4.1", baseUrl: "https://api.openai.com/v1" },
  gemini: {
    model: "gemini-2.5-flash",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
  },
};

export function llmConfig() {
  const env = process.env;
  const provider = ((env.LLM_PROVIDER as LlmProvider) ||
    (env.ANTHROPIC_API_KEY
      ? "anthropic"
      : env.OPENAI_API_KEY
        ? "openai"
        : env.GEMINI_API_KEY
          ? "gemini"
          : "mock")) as LlmProvider;
  if (provider === "mock") return { provider, model: "mock", baseUrl: "", apiKey: "" };
  const apiKey =
    env.LLM_API_KEY ||
    (provider === "anthropic"
      ? env.ANTHROPIC_API_KEY
      : provider === "openai"
        ? env.OPENAI_API_KEY
        : env.GEMINI_API_KEY) ||
    "";
  return {
    provider,
    apiKey,
    model: env.LLM_MODEL || DEFAULTS[provider].model,
    baseUrl: (env.LLM_BASE_URL || DEFAULTS[provider].baseUrl).replace(/\/$/, ""),
  };
}

export async function generateText(
  system: string,
  user: string,
  json = false,
  maxTokens = 6000,
  model?: string,
  thinking = true,
): Promise<string> {
  const cfg = { ...llmConfig() };
  if (model) cfg.model = model;
  if (cfg.provider === "mock") throw new Error("generateText called in mock mode");

  if (cfg.provider === "anthropic") {
    const res = await fetch(`${cfg.baseUrl}/v1/messages`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": cfg.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: maxTokens,
        // Thinking tokens bill as output; callers that do not need it turn it off.
        ...(thinking ? {} : { thinking: { type: "between_tools" } }),
        system,
        messages: [{ role: "user", content: user }],
      }),
    });
    if (!res.ok) throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 400)}`);
    const data = await res.json();
    // Token usage per call, to keep an eye on spend.
    console.log(`[llm] ${cfg.model} in=${data.usage?.input_tokens} out=${data.usage?.output_tokens}`);
    return (data.content as { type: string; text?: string }[])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
  }

  // OpenAI-compatible chat completions (OpenAI, Gemini, most sponsor gateways).
  const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model: cfg.model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      ...(json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 400)}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

function extractJson(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON object in LLM response");
  return JSON.parse(text.slice(start, end + 1));
}

// `mock` supplies the canned result used when no LLM key is configured.
export async function generateJson<T>(system: string, user: string, mock: () => T): Promise<T> {
  if (llmConfig().provider === "mock") return mock();
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return extractJson(await generateText(system, user, true)) as T;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}
