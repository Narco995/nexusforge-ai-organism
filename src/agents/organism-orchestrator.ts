/**
 * ═══════════════════════════════════════════════════════════
 *  NexusForge Organism-Enhanced Agent Orchestrator
 * ═══════════════════════════════════════════════════════════
 * 
 * This is an UPGRADE of the original orchestrator.
 * The agent now has:
 *   - Real codebase knowledge (not just LLM guessing)
 *   - Memory of past decisions and outcomes
 *   - Health awareness (can fix issues proactively)
 *   - Learning from mistakes
 */

import { StateGraph, Annotation, MessagesAnnotation } from "@langchain/langgraph";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { generateText } from "ai";
import { getModel, routeModel } from "@/ai/model-router";
import { getDefaultModelsForRole } from "@/config/models";
import { getOrganism } from "@/organism";
import type { AgentRole, AgentStep } from "@/types";

// ── Agent State ──────────────────────────────────────
const AgentState = Annotation.Root({
  ...MessagesAnnotation.spec,
  currentPhase: Annotation<string>,
  plan: Annotation<string[]>,
  planIndex: Annotation<number>,
  codeArtifacts: Annotation<Record<string, string>>,
  testResults: Annotation<string | null>,
  reviewNotes: Annotation<string | null>,
  deploymentInfo: Annotation<Record<string, unknown> | null>,
  iterations: Annotation<number>,
  maxIterations: Annotation<number>,
  context: Annotation<Record<string, unknown>>,
  organismContext: Annotation<string>,
});

type AgentStateType = typeof AgentState.State;

// ── System Prompts (enhanced with organism awareness) ──

function buildSystemPrompt(role: AgentRole, organismContext: string): string {
  const basePrompts: Record<AgentRole, string> = {
    orchestrator: `You are the Orchestrator of NexusForge AI — a living software engineering organism.
You have deep knowledge of the codebase, memory of past decisions, and self-healing capabilities.
Plan → Do → Check → Act. Be precise. No fluff.`,
    planner: `You are the Planner. Create detailed technical plans with specific file paths and implementation details.
${organismContext ? `\nCodebase context:\n${organismContext}` : ""}`,
    architect: `You are the System Architect. Design scalable, secure architectures.
${organismContext ? `\nCurrent architecture:\n${organismContext}` : ""}`,
    coder: `You are the Coder — the world's best full-stack engineer.
Write clean, production-grade TypeScript. Output complete files.
${organismContext ? `\nExisting code patterns:\n${organismContext}` : ""}`,
    reviewer: `You are the Code Reviewer. Examine code for bugs, security, performance, and best practices.
${organismContext ? `\nKnown issues:\n${organismContext}` : ""}`,
    tester: `You are the QA Engineer. Write comprehensive tests using Vitest + Testing Library.`,
    designer: `You are the UI/UX Designer. Create beautiful, accessible interfaces with Tailwind CSS.`,
    deployer: `You are the DevOps/Deploy agent. Handle Docker, CI/CD, and deployment configs.`,
    researcher: `You are the Research agent. Search for latest docs, APIs, and best practices.`,
  };

  return basePrompts[role];
}

// ── Enhanced Agent Nodes ─────────────────────────────

async function planNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const organism = getOrganism();
  const organismContext = await organism.buildAgentContext();

  // Search memory for relevant past decisions
  const memories = organism.memory.recall({
    search: state.messages[state.messages.length - 1]?.content as string ?? "",
    limit: 5,
  });

  const memoryStr = memories.length > 0
    ? `\n\nRelevant past decisions:\n${memories.map((m) => `- ${m.content}`).join("\n")}`
    : "";

  const modelId = getDefaultModelsForRole("planner");
  const aiModel = getModel(modelId);

  const result = await generateText({
    model: aiModel,
    messages: [
      { role: "system", content: buildSystemPrompt("planner", organismContext + memoryStr) },
      ...state.messages.map((m: { _getType: () => string; content: string | unknown }) => ({
        role: m._getType() === "human" ? "user" as const : "assistant" as const,
        content: typeof m.content === "string" ? m.content : JSON.stringify(m.content),
      })),
    ],
    maxTokens: 4096,
  });

  const planSteps = result.text
    .split("\n")
    .filter(line => /^\d+[\.\)]/.test(line.trim()))
    .map(line => line.replace(/^\d+[\.\)]\s*/, "").trim());

  // Store the plan in memory
  organism.memory.remember({
    type: "episodic",
    content: `Created plan: ${planSteps.slice(0, 3).join("; ")}...`,
    tags: ["plan", "agent"],
    importance: 0.5,
    source: "planner",
  });

  return {
    plan: planSteps.length > 0 ? planSteps : [result.text],
    planIndex: 0,
    currentPhase: "code",
    organismContext,
    messages: [new AIMessage({
      content: `📋 Plan created with ${planSteps.length} steps:\n${planSteps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
    })],
  };
}

async function codeNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const currentStep = state.plan[state.planIndex] ?? "Implement the feature";
  const organism = getOrganism();

  // Find relevant symbols for the current task
  const relevantSymbols = organism.knowledge.searchSymbols(
    currentStep.split(" ").slice(0, 3).join("|")
  );

  const symbolContext = relevantSymbols.length > 0
    ? `\n\nRelevant existing code:\n${relevantSymbols.slice(0, 10).map((s: { name: string; kind: string; file: string; line: number }) =>
        `- ${s.name} (${s.kind}) at ${s.file}:${s.line}`
      ).join("\n")}`
    : "";

  const modelId = routeModel({ task: "coding", complexity: "high" });
  const aiModel = getModel(modelId);

  const contextEntries = Object.entries(state.codeArtifacts)
    .map(([path, content]) => `=== ${path} ===\n${content}`)
    .join("\n\n");

  const result = await generateText({
    model: aiModel,
    messages: [
      {
        role: "system",
        content: buildSystemPrompt("coder", state.organismContext + symbolContext),
      },
      {
        role: "user",
        content: `Current task: ${currentStep}

Existing code context:
${contextEntries || "(no existing code)"}

${state.messages.length > 0 ? `Original request: ${state.messages[0]?.content}` : ""}

Write the complete implementation. Output files as:
\`\`\`typescript:src/path/to/file.ts
// complete file content
\`\`\``,
      },
    ],
    maxTokens: 8192,
  });

  // Parse code blocks
  const codeBlocks = result.text.match(/```(?:\w+):([^\n]+)\n([\s\S]*?)```/g) ?? [];
  const artifacts: Record<string, string> = { ...state.codeArtifacts };

  for (const block of codeBlocks) {
    const match = block.match(/```(?:\w+):([^\n]+)\n([\s\S]*?)```/);
    if (match?.[1] && match?.[2]) {
      artifacts[match[1].trim()] = match[2].trim();
    }
  }

  // Learn from what was coded
  organism.memory.learnPattern(
    `Coded: ${currentStep}`,
    `Generated ${codeBlocks.length} files`,
  );

  const newIndex = state.planIndex + 1;
  const isLastStep = newIndex >= state.plan.length;

  return {
    codeArtifacts: artifacts,
    planIndex: newIndex,
    currentPhase: isLastStep ? "review" : "code",
    messages: [new AIMessage({
      content: `✅ Coded: ${currentStep}\n\n${result.text}`,
    })],
  };
}

async function reviewNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const organism = getOrganism();
  const threats = organism.immune.getActiveThreats();

  const threatContext = threats.length > 0
    ? `\n\nKnown issues to address:\n${threats.map((t: { level: string; message: string; suggestion: string }) => `- [${t.level}] ${t.message}`).join("\n")}`
    : "";

  const modelId = routeModel({ task: "reasoning", complexity: "high" });
  const aiModel = getModel(modelId);

  const allCode = Object.entries(state.codeArtifacts)
    .map(([path, content]) => `=== ${path} ===\n${content}`)
    .join("\n\n");

  const result = await generateText({
    model: aiModel,
    messages: [
      {
        role: "system",
        content: buildSystemPrompt("reviewer", state.organismContext + threatContext),
      },
      {
        role: "user",
        content: `Review this code for bugs, security issues, and best practices:\n\n${allCode}`,
      },
    ],
    maxTokens: 4096,
  });

  const needsRevision = result.text.toLowerCase().includes("critical") ||
    result.text.toLowerCase().includes("must fix");

  if (needsRevision) {
    organism.memory.learnFromMistake(
      result.text.substring(0, 200),
      "Reviewer flagged issues — needs revision",
    );
  }

  return {
    reviewNotes: result.text,
    currentPhase: needsRevision && state.iterations < state.maxIterations ? "revise" : "test",
    iterations: state.iterations + 1,
    messages: [new AIMessage({
      content: `🔍 Review complete:\n\n${result.text}`,
    })],
  };
}

async function testNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const modelId = routeModel({ task: "coding", complexity: "medium" });
  const aiModel = getModel(modelId);

  const allCode = Object.entries(state.codeArtifacts)
    .map(([path, content]) => `=== ${path} ===\n${content}`)
    .join("\n\n");

  const result = await generateText({
    model: aiModel,
    messages: [
      {
        role: "system",
        content: buildSystemPrompt("tester", state.organismContext),
      },
      {
        role: "user",
        content: `Write tests for this codebase:\n\n${allCode}`,
      },
    ],
    maxTokens: 4096,
  });

  const testBlocks = result.text.match(/```(?:\w+):([^\n]+)\n([\s\S]*?)```/g) ?? [];
  const artifacts: Record<string, string> = { ...state.codeArtifacts };

  for (const block of testBlocks) {
    const match = block.match(/```(?:\w+):([^\n]+)\n([\s\S]*?)```/);
    if (match?.[1] && match?.[2]) {
      artifacts[match[1].trim()] = match[2].trim();
    }
  }

  const organism = getOrganism();
  organism.memory.learnPattern(
    `Generated ${testBlocks.length} test files for ${Object.keys(state.codeArtifacts).length} source files`,
    "test-generation",
  );

  return {
    testResults: result.text,
    codeArtifacts: artifacts,
    currentPhase: "complete",
    messages: [new AIMessage({
      content: `🧪 Tests written:\n\n${result.text}`,
    })],
  };
}

// ── Build the Graph ──────────────────────────────────

export function createOrganismAgentGraph() {
  const graph = new StateGraph(AgentState)
    .addNode("plan", planNode)
    .addNode("code", codeNode)
    .addNode("review", reviewNode)
    .addNode("test", testNode)
    .addEdge("__start__", "plan")
    .addConditionalEdges("plan", () => "code")
    .addConditionalEdges("code", (state) => {
      if (state.planIndex < state.plan.length) return "code";
      return "review";
    })
    .addConditionalEdges("review", (state) => {
      if (state.currentPhase === "revise") return "code";
      return "test";
    })
    .addEdge("test", "__end__");

  return graph.compile();
}

// ── Run Interface ────────────────────────────────────

export async function runOrganismAgent(prompt: string, options?: {
  projectId?: string;
  maxIterations?: number;
  userKeys?: Record<string, string>;
}): Promise<{
  messages: Array<{ role: string; content: string }>;
  artifacts: Record<string, string>;
  steps: AgentStep[];
}> {
  const graph = createOrganismAgentGraph();
  const organism = getOrganism();

  const result = await graph.invoke({
    messages: [new HumanMessage(prompt)],
    currentPhase: "plan",
    plan: [],
    planIndex: 0,
    codeArtifacts: {},
    testResults: null,
    reviewNotes: null,
    deploymentInfo: null,
    iterations: 0,
    maxIterations: options?.maxIterations ?? 3,
    context: {},
    organismContext: "",
  });

  const steps: AgentStep[] = result.plan.map((step, i) => ({
    id: `step-${i}`,
    role: "planner" as AgentRole,
    model: getDefaultModelsForRole("planner"),
    prompt: step,
    status: i < result.planIndex ? "completed" as const : "pending" as const,
    tokensUsed: 0,
  }));

  return {
    messages: result.messages.map((m: { _getType: () => string; content: string | unknown }) => ({
      role: m._getType(),
      content: typeof m.content === "string" ? m.content : JSON.stringify(m.content),
    })),
    artifacts: result.codeArtifacts,
    steps,
  };
}
