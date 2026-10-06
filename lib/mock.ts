import type { Child, ExtractionResult, GeneratedStory, MemoryItem, ParentQuestion } from "./types";

// Canned output used only when no LLM key is configured, so the full flow
// (including the real memory layer) can be exercised offline.

export function mockQuestions(memories: MemoryItem[]): { questions: ParentQuestion[] } {
  const known = memories.length > 0;
  return {
    questions: [
      {
        id: "q1",
        question: known
          ? "Last time the pattern was looking to a grown-up for help. Did that happen again today?"
          : "How did your child react in the moment?",
        whyAsking: known
          ? "Builds on what we remembered from the last story."
          : "Sets the hero's starting feelings.",
        options: ["Got upset", "Went quiet", "Asked me for help", "Tried to fix it alone"],
      },
      {
        id: "q2",
        question: "What do you hope they take away?",
        whyAsking: "Decides how the story ends.",
        options: ["It's okay to feel upset", "Sharing can feel good", "Try again tomorrow"],
      },
      {
        id: "q3",
        question: "What are they into right now?",
        whyAsking: "The story will star it.",
        options: ["Animals", "Space", "Dinosaurs", "Trains"],
      },
    ],
  };
}

export function mockStory(child: Child, memories: MemoryItem[]): GeneratedStory {
  const known = memories.length > 0;
  return {
    title: known ? "Pip and the Wobbly Tower" : "Pip and the Red Kite",
    lesson: "Big feelings are okay, and there is more than one kind way to solve a problem.",
    artStyle:
      "Soft watercolour picture book. Pip is a small round orange fox cub with a blue scarf.",
    personalizationNotes: known
      ? [
          `Used ${memories.length} memories about ${child.name}.`,
          "Earlier answers leaned on asking a grown-up, so no grown-up is nearby in this story.",
        ]
      : [`No memory yet for ${child.name}; this story is based only on today's answers.`],
    scenes: [
      { text: "Pip the fox cub loved the windy hill. Today Pip had a brand new toy to play with.", illustrationPrompt: "A fox cub on a breezy green hill holding a toy, smiling" },
      { text: "Along came Bo the bunny. \"Can I have a turn?\" asked Bo. Pip's tummy felt tight.", illustrationPrompt: "A bunny asking a fox cub for a turn, the fox cub looking unsure" },
      { text: "\"No! It's mine!\" said Pip. Bo's ears drooped. Bo sat down in the grass, very quiet.", illustrationPrompt: "A sad bunny sitting in the grass, fox cub hugging the toy" },
      { text: "Pip looked at Bo. Pip remembered feeling left out once too. It had felt heavy and grey.", illustrationPrompt: "Fox cub looking thoughtfully at the sad bunny" },
      { text: "Pip took a big breath and walked over. Soon they were both laughing in the wind.", illustrationPrompt: "Fox cub and bunny playing together happily on the hill" },
    ],
    quiz: [
      {
        id: "k1",
        question: "How do you think Bo felt sitting in the grass?",
        dimension: "naming_feelings",
        whyThisQuestion: "Checks which feeling words come naturally.",
        options: [
          { id: "a", text: "Sad", signal: "Names the basic feeling" },
          { id: "b", text: "Left out", signal: "Names a social feeling" },
          { id: "c", text: "A bit cross with Pip", signal: "Sees mixed feelings" },
        ],
      },
      {
        id: "k2",
        question: "What would you do if you were Pip?",
        dimension: "conflict_resolution",
        whyThisQuestion: known
          ? "Revisits conflict handling, where earlier answers leaned on adults."
          : "First look at how conflict is handled.",
        options: [
          { id: "a", text: "Give Bo a turn", signal: "Resolves directly by sharing" },
          { id: "b", text: "Get a grown-up", signal: "Looks to an adult" },
          { id: "c", text: "Play somewhere else", signal: "Avoids the conflict" },
          { id: "d", text: "Say sorry to Bo", signal: "Repairs the relationship" },
        ],
      },
      {
        id: "k3",
        question: "Why did Pip say \"It's mine\"?",
        dimension: "perspective_taking",
        whyThisQuestion: "Sees whether both sides of the story are understood.",
        options: [
          { id: "a", text: "Pip was scared it would break", signal: "Sees worry behind behaviour" },
          { id: "b", text: "Pip wasn't finished playing", signal: "Sees fairness to self" },
          { id: "c", text: "Pip was being mean", signal: "Judges the behaviour" },
        ],
      },
    ],
  };
}

export function mockExtraction(child: Child, source: "parent" | "child", payload: string): ExtractionResult {
  if (source === "parent") {
    return {
      memories: [
        {
          content: `${child.name}'s parent reported: ${payload.slice(0, 160)}`,
          kind: "parent_observation",
          dimension: "fairness_sharing",
        },
      ],
    };
  }
  return {
    memories: [
      {
        content: `${child.name}'s quiz reasoning (mock extraction): ${payload.slice(0, 200)}`,
        kind: "child_reasoning",
        dimension: "conflict_resolution",
      },
    ],
    kidFeedback: "You thought really carefully about how Bo felt. That is what good friends do!",
    parentSummary: `${child.name} completed the quiz. (Mock summary: set an LLM key for real analysis.)`,
  };
}
