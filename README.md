# NexusForge AI — The Living Organism

> Not just another AI coding assistant. A software engineering **organism** that understands, remembers, heals, and grows.

## What Makes This Different

Every AI coding tool today follows the same pattern: you ask, it answers, conversation ends, everything is forgotten. **NexusForge is different.** It's a living system with organs, memory, a nervous system, and an immune system.

| Feature | Cursor | Devin | **NexusForge** |
|---|---|---|---|
| Codebase understanding | Vector search | File access | **Structural + relational graph** |
| Persistent memory | None | None | **Grows across sessions** |
| Self-healing | None | None | **Diagnoses + auto-fixes** |
| Real-time awareness | Partial | None | **File watcher + event bus** |
| Learns from mistakes | None | None | **Memory with decay** |
| Dependency graph | None | None | **Full graph traversal** |

## Architecture — The Four Organs

```
nexusforge-ai/
└── src/organism/
    ├── core/
    │   ├── organ.ts           # Base class (ROS 2 lifecycle state machine)
    │   └── supervisor.ts      # The heart — orchestrates all organs
    ├── knowledge/
    │   └── engine.ts          # The brain — codebase understanding
    ├── memory/
    │   └── system.ts          # The soul — persistent learning
    ├── immune-system/
    │   └── defender.ts        # Self-healing engine
    ├── nervous-system/
    │   ├── event-bus.ts       # Typed event system (40+ event types)
    │   └── file-watcher.ts    # Sensory organ — filesystem monitoring
    ├── init.ts                # Bootstrap on server start
    └── index.ts               # Public API
```

### 🧠 Knowledge Engine — The Brain

Parses codebases into structured knowledge, not just searchable text.

- **Symbol extraction**: Functions, classes, interfaces, types, enums with line numbers
- **Dependency graph**: What imports what, what calls what — full graph traversal
- **Merkle tree change detection**: Same tech as Cursor — skip unchanged files on re-index
- **Symbol search**: `findSymbol("useAuth")` returns every location instantly
- **Path finding**: BFS from file A to file B through the dependency chain

```typescript
const organism = getOrganism();
await organism.knowledge.indexProject("/path/to/project");

// Find all locations of a symbol
const locations = organism.knowledge.findSymbol("MyComponent");

// Find what depends on a file
const importers = organism.knowledge.findImporters("src/utils.ts");

// Get codebase overview
const summary = organism.knowledge.getCodebaseSummary();
// → { totalFiles: 142, totalSymbols: 891, dependencyEdges: 312, ... }
```

### 🧬 Memory System — The Soul

Three memory types inspired by human cognition:

| Type | Purpose | Example |
|---|---|---|
| **Episodic** | What happened | "User asked to build auth system" |
| **Semantic** | What we know | "User prefers Zustand for state" |
| **Procedural** | How we do things | "Use `useCallback` for event handlers" |

**Memory decay**: Like human memory. Frequently accessed memories strengthen. Forgotten ones fade. Important memories decay slower.

```typescript
// Learn from experience
organism.memory.learnFromMistake(
  "Used `any` type in API response",
  "Always define proper TypeScript interfaces"
);

// Remember user preferences
organism.memory.learnPreference("stateManagement", "zustand");
organism.memory.learnPreference("styling", "tailwind");

// Recall relevant memories
const memories = organism.memory.recall({
  search: "authentication",
  type: "procedural",
  limit: 5,
});
```

### 🛡️ Immune System — Self-Healing

Proactively monitors and responds to threats:

- **Build failures**: Diagnoses TypeScript errors by error code, suggests fixes
- **Test failures**: Analyzes assertion mismatches, timeouts, null references
- **Dependency vulnerabilities**: Flags known problematic packages, runs `npm audit`
- **Auto-fix**: Can install missing modules, run `npm audit fix`

```typescript
// Get health report
const report = await organism.immune.runHealthReport();
// → { score: 85, threats: [...], recommendations: [...] }

// Attempt auto-fix on a threat
const result = await organism.immune.attemptAutoFix(threatId);
// → { success: true, message: "Installed missing module: lodash" }
```

### ⚡ Nervous System — Event Bus

Typed, timestamped, traceable events connecting all organs:

```typescript
// 40+ event types covering:
// fs:file-created, fs:file-modified, fs:file-deleted
// git:commit, git:branch-switched, git:conflict
// code:ast-parsed, code:dependency-changed
// test:started, test:passed, test:failed
// build:started, build:success, build:failed
// health:check, health:warning, health:critical
// organism:heartbeat, organism:wake, organism:sleep

// Subscribe to events
const unsub = nervousSystem.on("test:failed", (event) => {
  console.log("Test failed:", event.payload);
});

// Emit events
nervousSystem.emit({
  type: "build:failed",
  source: "compiler",
  timestamp: Date.now(),
  payload: { error: "Cannot find module" },
  priority: "critical",
});
```

### 🔧 Organ Lifecycle (ROS 2 Inspired)

Every organ follows a deterministic state machine:

```
Unconfigured → Inactive → Active → Finalized
     ↑            ↓          ↓
     └── Cleanup ←┘    Deactivate
```

- **Deterministic**: Can't activate without configuring
- **Health monitoring**: Each organ reports heartbeats and metrics
- **Graceful shutdown**: Resources released in correct order
- **Error recovery**: Failed transitions move to error state, can be recovered

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, RSC, Server Actions) |
| Language | TypeScript 5.8 (strict mode) |
| Styling | Tailwind CSS 4 + shadcn/ui |
| Animation | Framer Motion + React Three Fiber |
| AI SDK | Vercel AI SDK v4 + LangGraph.js |
| Database | Supabase PostgreSQL + Drizzle ORM + pgvector |
| Auth | Clerk |
| State | Zustand + Jotai |
| Billing | Stripe |
| Multi-LLM | OpenAI, Anthropic, Google, xAI, DeepSeek, Mistral, Groq |

## Multi-LLM Fusion

8 providers, intelligent routing, ensemble mode:

| Provider | Models | Best For |
|---|---|---|
| OpenAI | o1, o3-mini, GPT-4o | Reasoning, coding |
| Anthropic | Claude 3.5 Sonnet/Haiku | Coding, agentic tasks |
| Google | Gemini 2.0 Flash/Pro | Speed, long context |
| xAI | Grok-3 | Reasoning, real-time |
| DeepSeek | R1, V3 | Reasoning, coding |
| Mistral | Large 2 | Coding, EU compliance |
| Groq | Llama 3.3 70B | Ultra-fast inference |

**Ensemble mode**: Run 5 models in parallel, LLM-as-judge picks the winner.

## Quick Start

```bash
git clone https://github.com/Narco995/nexusforge-ai-organism.git
cd nexusforge-ai-organism
npm install --legacy-peer-deps

cp .env.example .env.local
# Fill in your API keys

npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## API Routes

| Route | Method | Purpose |
|---|---|---|
| `/api/chat` | POST | Streaming chat with single model or ensemble |
| `/api/agent` | POST | Full agent runs (plan → code → review → test) |
| `/api/organism` | GET | Organism status (health, organs, memory) |
| `/api/organism` | POST | Chat with organism-enriched context |
| `/api/models` | GET | List available models |
| `/api/projects` | CRUD | Project management |
| `/api/deploy` | POST | One-click deploy |
| `/api/github` | POST | GitHub sync |

## Using the Organism

```typescript
import { getOrganism } from "@/organism";

// Boot the organism with a project
const organism = getOrganism();
await organism.boot("/path/to/your/project");

// Get enriched context for the LLM
const context = await organism.buildAgentContext();

// Query the codebase
const answer = await organism.query("Where is the auth logic?");

// Get organism status
const status = organism.getStatus();
// → { state: "alive", organs: [...], memoryCount: 42, healthScore: 95 }
```

## Environment Variables

```env
# Required: At least one LLM provider
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

# Required: Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk-...
CLERK_SECRET_KEY=sk-...

# Required: Database
DATABASE_URL=postgresql://...

# Optional: More providers for ensemble mode
GOOGLE_GENERATIVE_AI_API_KEY=...
XAI_API_KEY=...
DEEPSEEK_API_KEY=...
MISTRAL_API_KEY=...
GROQ_API_KEY=...
```

## License

MIT
