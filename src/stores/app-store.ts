import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import type { MessageRole } from "@/types";

interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  model?: string;
  tokensUsed?: number;
  timestamp: Date;
  isStreaming?: boolean;
}

interface ModelUsage {
  modelId: string;
  tokensUsed: number;
  costUsd: number;
  requestCount: number;
}

interface AgentState {
  status: "idle" | "planning" | "coding" | "reviewing" | "testing" | "complete" | "error";
  currentStep: string;
  progress: number;
  plan: string[];
  planIndex: number;
  artifacts: Record<string, string>;
}

interface AppState {
  // Chat
  messages: ChatMessage[];
  isStreaming: boolean;
  activeConversationId: string | null;
  addMessage: (msg: Omit<ChatMessage, "id" | "timestamp">) => void;
  updateMessage: (id: string, update: Partial<ChatMessage>) => void;
  clearMessages: () => void;
  setStreaming: (v: boolean) => void;
  setActiveConversation: (id: string) => void;

  // Agent
  agentState: AgentState;
  setAgentStatus: (status: AgentState["status"]) => void;
  setAgentStep: (step: string) => void;
  setAgentProgress: (progress: number) => void;
  setAgentPlan: (plan: string[], index: number) => void;
  setAgentArtifacts: (artifacts: Record<string, string>) => void;
  resetAgent: () => void;

  // Models
  selectedModels: string[];
  ensembleMode: boolean;
  ensembleStrategy: "majority_vote" | "llm_judge" | "self_critique" | "chain_of_thought_merge" | "best_of_n";
  modelUsage: ModelUsage[];
  setSelectedModels: (models: string[]) => void;
  setEnsembleMode: (v: boolean) => void;
  setEnsembleStrategy: (s: AppState["ensembleStrategy"]) => void;
  addModelUsage: (usage: ModelUsage) => void;

  // UI
  sidebarOpen: boolean;
  rightPanelOpen: boolean;
  rightPanelTab: "thoughts" | "models" | "architecture" | "usage";
  previewOpen: boolean;
  voiceMode: boolean;
  theme: "dark" | "light";
  toggleSidebar: () => void;
  toggleRightPanel: () => void;
  setRightPanelTab: (tab: AppState["rightPanelTab"]) => void;
  togglePreview: () => void;
  toggleVoiceMode: () => void;
  setTheme: (t: "dark" | "light") => void;

  // Project
  activeProjectId: string | null;
  activeProjectName: string;
  setActiveProject: (id: string | null, name?: string) => void;
}

const initialAgentState: AgentState = {
  status: "idle",
  currentStep: "",
  progress: 0,
  plan: [],
  planIndex: 0,
  artifacts: {},
};

export const useAppStore = create<AppState>()(
  devtools(
    persist(
      (set) => ({
        // Chat
        messages: [],
        isStreaming: false,
        activeConversationId: null,
        addMessage: (msg) =>
          set((s) => ({
            messages: [
              ...s.messages,
              { ...msg, id: crypto.randomUUID(), timestamp: new Date() },
            ],
          })),
        updateMessage: (id, update) =>
          set((s) => ({
            messages: s.messages.map((m) => (m.id === id ? { ...m, ...update } : m)),
          })),
        clearMessages: () => set({ messages: [] }),
        setStreaming: (v) => set({ isStreaming: v }),
        setActiveConversation: (id) => set({ activeConversationId: id }),

        // Agent
        agentState: initialAgentState,
        setAgentStatus: (status) =>
          set((s) => ({ agentState: { ...s.agentState, status } })),
        setAgentStep: (step) =>
          set((s) => ({ agentState: { ...s.agentState, currentStep: step } })),
        setAgentProgress: (progress) =>
          set((s) => ({ agentState: { ...s.agentState, progress } })),
        setAgentPlan: (plan, index) =>
          set((s) => ({ agentState: { ...s.agentState, plan, planIndex: index } })),
        setAgentArtifacts: (artifacts) =>
          set((s) => ({ agentState: { ...s.agentState, artifacts } })),
        resetAgent: () => set({ agentState: initialAgentState }),

        // Models
        selectedModels: ["claude-3-5-sonnet-20241022"],
        ensembleMode: false,
        ensembleStrategy: "llm_judge",
        modelUsage: [],
        setSelectedModels: (models) => set({ selectedModels: models }),
        setEnsembleMode: (v) => set({ ensembleMode: v }),
        setEnsembleStrategy: (s) => set({ ensembleStrategy: s }),
        addModelUsage: (usage) =>
          set((s) => {
            const existing = s.modelUsage.find((u) => u.modelId === usage.modelId);
            if (existing) {
              return {
                modelUsage: s.modelUsage.map((u) =>
                  u.modelId === usage.modelId
                    ? {
                        ...u,
                        tokensUsed: u.tokensUsed + usage.tokensUsed,
                        costUsd: u.costUsd + usage.costUsd,
                        requestCount: u.requestCount + 1,
                      }
                    : u
                ),
              };
            }
            return { modelUsage: [...s.modelUsage, { ...usage, requestCount: 1 }] };
          }),

        // UI
        sidebarOpen: true,
        rightPanelOpen: true,
        rightPanelTab: "thoughts",
        previewOpen: false,
        voiceMode: false,
        theme: "dark",
        toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
        toggleRightPanel: () => set((s) => ({ rightPanelOpen: !s.rightPanelOpen })),
        setRightPanelTab: (tab) => set({ rightPanelTab: tab }),
        togglePreview: () => set((s) => ({ previewOpen: !s.previewOpen })),
        toggleVoiceMode: () => set((s) => ({ voiceMode: !s.voiceMode })),
        setTheme: (t) => set({ theme: t }),

        // Project
        activeProjectId: null,
        activeProjectName: "",
        setActiveProject: (id, name) =>
          set({ activeProjectId: id, activeProjectName: name ?? "" }),
      }),
      {
        name: "nexusforge-store",
        partialize: (state) => ({
          selectedModels: state.selectedModels,
          ensembleMode: state.ensembleMode,
          ensembleStrategy: state.ensembleStrategy,
          theme: state.theme,
          sidebarOpen: state.sidebarOpen,
        }),
      }
    )
  )
);
