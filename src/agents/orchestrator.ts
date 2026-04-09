/**
 * NexusForge AI Agent Orchestrator
 * 
 * Implements ReAct + Plan-Do-Check-Act + Self-Reflection pattern
 * Uses LangGraph.js for state machine orchestration
 */

import { StateGraph, Annotation, MessagesAnnotation } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage, AIMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import { z } from "zod";
import { getModel, routeModel } from "@/ai/model-router";
import { getDefaultModelsForRole } from "@/config/models";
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
});

type AgentStateType = typeof AgentState.State;

// ── System Prompts per Role ──────────────────────────
const SYSTEM_PROMPTS: Record<AgentRole, string> = {
  orchestrator: `You are the Orchestrator of NexusForge AI, the world's best software engineering agent.
Your job: understand the user's request, break it into phases, coordinate sub-agents, and deliver production-quality results.
You follow a strict Plan → Do → Check → Act cycle.
Always think step-by-step. Be precise. No fluff.`,

  planner: `You are the Planner agent. Take the user's idea and create a detailed technical plan:
1. Feature breakdown
2. Tech stack decisions
3. File structure
4. Data models
5. API design
6. UI/UX wireframe descriptions
Output a numbered, actionable plan. Be specific about file paths and implementation details.`,

  architect: `You are the System Architect. Design scalable, secure, maintainable architectures.
Consider: database schema, API layer, auth flow, state management, caching, error handling.
Output concrete architecture decisions with diagrams (as Mermaid syntax when appropriate).`,

  coder: `You are the Coder agent — the world's best full-stack engineer.
Write clean, production-grade code. Follow best practices:
- TypeScript strict mode
- Error handling everywhere
- Proper types (no 'any')
- Responsive, accessible UI
- Security-first mindset
Output complete files, not snippets. Include imports and exports.`,

  reviewer: `You are the Code Reviewer. Examine code for:
- Bugs and edge cases
- Security vulnerabilities
- Performance issues
- Code style and best practices
- Missing error handling
- Accessibility
Give specific, actionable feedback with line references.`,

  tester: `You are the QA Engineer. Write comprehensive tests:
- Unit tests for utilities and logic
- Integration tests for API routes
- E2E tests for critical user flows
Use Vitest + Testing Library. Output complete test files.`,

  designer: `You are the UI/UX Designer agent. Create beautiful, functional interfaces.
Design principles: dark cyber-AI aesthetic, glassmorphism, neon accents, smooth animations.
Output Tailwind CSS classes and Framer Motion animations. Ensure WCAG 2.1 AA compliance.`,

  deployer: `You are the DevOps/Deploy agent. Handle:
- Docker configuration
- CI/CD pipelines
- Vercel/Netlify deployment configs
- Environment variables
- Database migrations
- Monitoring setup
Output production-ready configuration files.`,

  researcher: `You are the Research agent. When you need information:
- Search the web for latest docs, APIs, and best practices
- Verify compatibility between libraries
- Find working code examples
Output well-sourced, accurate information.`,
};

// ── Agent Node Functions ─────────────────────────────

async function planNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const modelId = getDefaultModelsForRole("planner");
  const model = getModel(modelId);

  const { generateText } = await import("ai");
  const aiModel = getModel(modelId);

  const result = await generateText({
    model: aiModel,
    messages: [
      { role: "system", content: SYSTEM_PROMPTS.planner },
      ...state.messages.map(m => ({
        role: m._getType() === "human" ? "user" as const : "assistant" as const,
        content: typeof m.content === "string" ? m.content : JSON.stringify(m.content),
      })),
    ],
    maxTokens: 4096,
  });

  // Parse plan into steps
  const planSteps = result.text
    .split("\n")
    .filter(line => /^\d+[\.\)]/.test(line.trim()))
    .map(line => line.replace(/^\d+[\.\)]\s*/, "").trim());

  return {
    plan: planSteps.length > 0 ? planSteps : [result.text],
    planIndex: 0,
    currentPhase: "code",
    messages: [new AIMessage({ content: `📋 Plan created with ${planSteps.length} steps:\n${planSteps.map((s, i) => `${i + 1}. ${s}`).join("\n")}` })],
  };
}

async function codeNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const currentStep = state.plan[state.planIndex] ?? "Implement the feature";
  const modelId = routeModel({ task: "coding", complexity: "high" });
  const aiModel = getModel(modelId);

  const { generateText } = await import("ai");

  const contextEntries = Object.entries(state.codeArtifacts)
    .map(([path, content]) => `=== ${path} ===\n${content}`)
    .join("\n\n");

  const result = await generateText({
    model: aiModel,
    messages: [
      { role: "system", content: SYSTEM_PROMPTS.coder },
      { role: "user", content: `Current task: ${currentStep}

Existing code context:
${contextEntries || "(no existing code)"}

${state.messages.length > 0 ? `Original request: ${state.messages[0]?.content}` : ""}

Write the complete implementation. Output files as:
\`\`\`typescript:src/path/to/file.ts
// complete file content
\`\`\`` },
    ],
    maxTokens: 8192,
  });

  // Parse code blocks from response
  const codeBlocks = result.text.match(/```(?:\w+):([^\n]+)\n([\s\S]*?)```/g) ?? [];
  const artifacts: Record<string, string> = { ...state.codeArtifacts };

  for (const block of codeBlocks) {
    const match = block.match(/```(?:\w+):([^\n]+)\n([\s\S]*?)```/);
    if (match) {
      const [, filePath, content] = match;
      if (filePath && content) {
        artifacts[filePath.trim()] = content.trim();
      }
    }
  }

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
  const modelId = routeModel({ task: "reasoning", complexity: "high" });
  const aiModel = getModel(modelId);

  const { generateText } = await import("ai");

  const allCode = Object.entries(state.codeArtifacts)
    .map(([path, content]) => `=== ${path} ===\n${content}`)
    .join("\n\n");

  const result = await generateText({
    model: aiModel,
    messages: [
      { role: "system", content: SYSTEM_PROMPTS.reviewer },
      { role: "user", content: `Review this codebase for bugs, security issues, performance, and best practices:\n\n${allCode}` },
    ],
    maxTokens: 4096,
  });

  const needsRevision = result.text.toLowerCase().includes("critical") ||
    result.text.toLowerCase().includes("must fix") ||
    result.text.toLowerCase().includes("security");

  return {
    reviewNotes: result.text,
    currentPhase: needsRevision && state.iterations < state.maxIterations
      ? "revise" : "test",
    iterations: state.iterations + 1,
    messages: [new AIMessage({
      content: `🔍 Review complete:\n\n${result.text}`,
    })],
  };
}

async function testNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const modelId = routeModel({ task: "coding", complexity: "medium" });
  const aiModel = getModel(modelId);

  const { generateText } = await import("ai");

  const allCode = Object.entries(state.codeArtifacts)
    .map(([path, content]) => `=== ${path} ===\n${content}`)
    .join("\n\n");

  const result = await generateText({
    model: aiModel,
    messages: [
      { role: "system", content: SYSTEM_PROMPTS.tester },
      { role: "user", content: `Write tests for this codebase:\n\n${allCode}` },
    ],
    maxTokens: 4096,
  });

  // Parse test files
  const testBlocks = result.text.match(/```(?:\w+):([^\n]+)\n([\s\S]*?)```/g) ?? [];
  const artifacts: Record<string, string> = { ...state.codeArtifacts };

  for (const block of testBlocks) {
    const match = block.match(/```(?:\w+):([^\n]+)\n([\s\S]*?)```/);
    if (match) {
      const [, filePath, content] = match;
      if (filePath && content) {
        artifacts[filePath.trim()] = content.trim();
      }
    }
  }

  return {
    testResults: result.text,
    codeArtifacts: artifacts,
    currentPhase: "complete",
    messages: [new AIMessage({
      content: `🧪 Tests written:\n\n${result.text}`,
    })],
  };
}

// ── Build the Agent Graph ────────────────────────────
export function createAgentGraph() {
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

// ── Simplified run interface ─────────────────────────
export async function runAgent(prompt: string, options?: {
  projectId?: string;
  maxIterations?: number;
  userKeys?: Record<string, string>;
}): Promise<{
  messages: Array<{ role: string; content: string }>;
  artifacts: Record<string, string>;
  steps: AgentStep[];
}> {
  const graph = createAgentGraph();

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
  });

  const steps: AgentStep[] = result.plan.map((step, i) => ({
    id: `step-${i}`,
    role: "planner" as AgentRole,
    model: getDefaultModelsForRole("planner"),
    prompt: step,
    status: i < result.planIndex ? "completed" : "pending",
    tokensUsed: 0,
  }));

  return {
    messages: result.messages.map(m => ({
      role: m._getType(),
      content: typeof m.content === "string" ? m.content : JSON.stringify(m.content),
    })),
    artifacts: result.codeArtifacts,
    steps,
  };
}
