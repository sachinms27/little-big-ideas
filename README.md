# Little Big Ideas

Personalized stories that help kids grow in emotional intelligence, with a long-term memory layer (Mem0) that makes each day's story and quiz fit the child better than the last.

## How it works

1. **Parent** enters an idea for today's story (something that happened, a feeling, a lesson).
2. The app asks the parent 3-5 follow-up questions, informed by what memory already holds.
3. An LLM writes a short illustrated story and a reflection quiz. There are no right or wrong answers: each option reveals a way of reasoning, and the child explains why they picked it.
4. The parent's input and the child's choices and reasoning are distilled into observations and stored in **Mem0**.
5. The next story, questionnaire and quiz all recall that memory. The Insights page shows what is remembered and how it shaped each story.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in keys
npm run dev
```

Requires Node 20+. Open http://localhost:3000.

## Configuration (`.env.local`)

| Variable | Purpose |
|---|---|
| `MEM0_API_KEY` | Memory layer. Without it, memory falls back to a local JSON file. |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | Text LLM (first one set wins). With none set, the app runs on canned mock text. |
| `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | Override for any OpenAI-compatible endpoint (OpenRouter, Groq). |
| `IMAGE_PROVIDER` | `openai`, `gemini`, or `svg` (pictures drawn by the text LLM). |

## Layout

- `prompts/` - the three system prompts (parent questions, story and quiz, memory extraction). Plain Markdown, re-read on every request. Keep the JSON shape at the bottom of each file.
- `lib/memory/` - memory adapter (Mem0, local fallback).
- `lib/pipeline.ts` - the parent-questions, story and quiz-submission flows.
- `app/` - Next.js pages (`parent`, `kid`, `insights`) and API routes.

App state (children, stories, cached illustrations) is stored in `.data/`, which is not committed.
