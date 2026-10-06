import { handle } from "@/lib/api";
import { imageProviderName } from "@/lib/images";
import { llmConfig } from "@/lib/llm";
import { memoryStore } from "@/lib/memory";

export const dynamic = "force-dynamic";

export const GET = () =>
  handle(() => {
    const llm = llmConfig();
    return {
      llm: llm.provider === "mock" ? "mock" : `${llm.provider} (${llm.model})`,
      llmMock: llm.provider === "mock",
      memory: memoryStore().name,
      images: imageProviderName(),
    };
  });
