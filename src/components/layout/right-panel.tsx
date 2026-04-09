"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain, BarChart3, GitBranch, Eye, EyeOff,
  Layers, Activity, DollarSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/stores/app-store";
import { cn, formatNumber, formatCost } from "@/lib/utils";

export function RightPanel() {
  const { rightPanelOpen, rightPanelTab, setRightPanelTab, modelUsage, agentState } = useAppStore();

  if (!rightPanelOpen) return null;

  const tabs = [
    { id: "thoughts" as const, icon: Brain, label: "Agent" },
    { id: "models" as const, icon: Layers, label: "Models" },
    { id: "architecture" as const, icon: GitBranch, label: "Arch" },
    { id: "usage" as const, icon: BarChart3, label: "Usage" },
  ];

  return (
    <motion.aside
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 340, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      className="h-full border-l border-zinc-800/50 bg-zinc-950/50 flex flex-col overflow-hidden"
    >
      {/* Tabs */}
      <div className="flex border-b border-zinc-800/50">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setRightPanelTab(tab.id)}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-medium transition-colors border-b-2",
              rightPanelTab === tab.id
                ? "text-cyan-400 border-cyan-400"
                : "text-zinc-500 border-transparent hover:text-zinc-300"
            )}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {rightPanelTab === "thoughts" && <AgentThoughts state={agentState} />}
        {rightPanelTab === "models" && <ModelsPanel usage={modelUsage} />}
        {rightPanelTab === "architecture" && <ArchitecturePanel />}
        {rightPanelTab === "usage" && <UsagePanel usage={modelUsage} />}
      </div>
    </motion.aside>
  );
}

function AgentThoughts({ state }: { state: any }) {
  if (state.status === "idle") {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-center">
        <Brain className="w-8 h-8 text-zinc-700 mb-3" />
        <p className="text-sm text-zinc-500">Agent thoughts will appear here</p>
        <p className="text-xs text-zinc-600 mt-1">Start a conversation to see the AI reasoning</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="w-4 h-4 text-cyan-400" />
        <span className="text-sm font-medium text-zinc-300">Agent Activity</span>
        <span className={cn(
          "text-xs px-2 py-0.5 rounded-full",
          state.status === "complete" ? "bg-green-500/10 text-green-400" : "bg-cyan-500/10 text-cyan-400"
        )}>
          {state.status}
        </span>
      </div>

      {state.plan.map((step: string, i: number) => (
        <div
          key={i}
          className={cn(
            "flex gap-3 text-sm",
            i < state.planIndex ? "text-zinc-400" : "text-zinc-600"
          )}
        >
          <div className={cn(
            "w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5",
            i < state.planIndex && "bg-green-500/20 text-green-400",
            i === state.planIndex && "bg-cyan-500/20 text-cyan-400 ring-1 ring-cyan-500/50",
            i > state.planIndex && "bg-zinc-800 text-zinc-600"
          )}>
            {i < state.planIndex ? "✓" : i + 1}
          </div>
          <span className="line-clamp-2">{step}</span>
        </div>
      ))}
    </div>
  );
}

function ModelsPanel({ usage }: { usage: any[] }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-zinc-300 mb-4">Active Models</h3>
      {usage.length === 0 ? (
        <p className="text-xs text-zinc-600">No model usage yet</p>
      ) : (
        usage.map((u) => (
          <div
            key={u.modelId}
            className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/50"
          >
            <div>
              <p className="text-sm text-zinc-300">{u.modelId}</p>
              <p className="text-xs text-zinc-600">{u.requestCount} requests</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-zinc-300">{formatNumber(u.tokensUsed)}</p>
              <p className="text-xs text-zinc-600">{formatCost(u.costUsd)}</p>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function ArchitecturePanel() {
  return (
    <div className="flex flex-col items-center justify-center h-48 text-center">
      <GitBranch className="w-8 h-8 text-zinc-700 mb-3" />
      <p className="text-sm text-zinc-500">Architecture diagram</p>
      <p className="text-xs text-zinc-600 mt-1">Auto-generated from your project</p>
    </div>
  );
}

function UsagePanel({ usage }: { usage: any[] }) {
  const totalTokens = usage.reduce((sum, u) => sum + u.tokensUsed, 0);
  const totalCost = usage.reduce((sum, u) => sum + u.costUsd, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/50">
          <p className="text-xs text-zinc-500 mb-1">Total Tokens</p>
          <p className="text-lg font-bold text-zinc-100">{formatNumber(totalTokens)}</p>
        </div>
        <div className="p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/50">
          <p className="text-xs text-zinc-500 mb-1">Total Cost</p>
          <p className="text-lg font-bold text-zinc-100">{formatCost(totalCost)}</p>
        </div>
      </div>

      <h3 className="text-sm font-medium text-zinc-300">Breakdown by Model</h3>
      {usage.map((u) => (
        <div key={u.modelId} className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-zinc-400">{u.modelId}</span>
            <span className="text-zinc-500">{formatCost(u.costUsd)}</span>
          </div>
          <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-violet-500 rounded-full"
              style={{ width: `${Math.min((u.tokensUsed / Math.max(totalTokens, 1)) * 100, 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
