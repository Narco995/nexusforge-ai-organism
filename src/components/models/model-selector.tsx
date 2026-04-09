"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check, ChevronDown, Zap, Sparkles, Brain, Code,
  Eye, Cpu, Gauge, DollarSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/stores/app-store";
import { MODEL_CATALOG } from "@/config/models";
import { cn, getModelColor, getModelProvider } from "@/lib/utils";

const CAPABILITY_ICONS: Record<string, React.ReactNode> = {
  reasoning: <Brain className="w-3 h-3" />,
  coding: <Code className="w-3 h-3" />,
  creative: <Sparkles className="w-3 h-3" />,
  fast: <Gauge className="w-3 h-3" />,
  vision: <Eye className="w-3 h-3" />,
  tool_use: <Cpu className="w-3 h-3" />,
};

export function ModelSelector() {
  const [open, setOpen] = useState(false);
  const {
    selectedModels, ensembleMode,
    setSelectedModels, setEnsembleMode,
  } = useAppStore();

  const toggleModel = (id: string) => {
    if (ensembleMode) {
      const next = selectedModels.includes(id)
        ? selectedModels.filter((m) => m !== id)
        : [...selectedModels, id].slice(0, 5);
      setSelectedModels(next);
    } else {
      setSelectedModels([id]);
      setOpen(false);
    }
  };

  const primaryModel = MODEL_CATALOG.find((m) => m.id === selectedModels[0]);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900/80 border border-zinc-800/50 hover:border-zinc-700 transition-all text-sm"
      >
        {primaryModel && (
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: getModelColor(primaryModel.id) }}
          />
        )}
        <span className="text-zinc-300">
          {ensembleMode
            ? `${selectedModels.length} models`
            : primaryModel?.displayName ?? "Select model"}
        </span>
        <ChevronDown className={cn(
          "w-3.5 h-3.5 text-zinc-500 transition-transform",
          open && "rotate-180"
        )} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="absolute bottom-full mb-2 left-0 w-80 max-h-96 overflow-y-auto rounded-2xl bg-zinc-900/95 border border-zinc-800/80 backdrop-blur-xl shadow-2xl z-50"
            >
              {/* Ensemble toggle */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800/50">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-violet-400" />
                  <span className="text-sm font-medium text-zinc-300">Ensemble Mode</span>
                </div>
                <button
                  onClick={() => setEnsembleMode(!ensembleMode)}
                  className={cn(
                    "w-10 h-5 rounded-full transition-colors relative",
                    ensembleMode ? "bg-violet-500" : "bg-zinc-700"
                  )}
                >
                  <motion.div
                    animate={{ x: ensembleMode ? 20 : 2 }}
                    className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow"
                  />
                </button>
              </div>

              {ensembleMode && (
                <div className="px-4 py-2 bg-violet-500/5 border-b border-zinc-800/50">
                  <p className="text-xs text-violet-300/70">
                    Select 2-5 models to run in parallel. Best response wins.
                  </p>
                </div>
              )}

              {/* Model list grouped by tier */}
              {(["flagship", "balanced", "economy"] as const).map((tier) => (
                <div key={tier}>
                  <div className="px-4 py-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    {tier}
                  </div>
                  {MODEL_CATALOG.filter((m) => m.tier === tier).map((model) => {
                    const isSelected = selectedModels.includes(model.id);
                    return (
                      <button
                        key={model.id}
                        onClick={() => toggleModel(model.id)}
                        className={cn(
                          "w-full flex items-center gap-3 px-4 py-2.5 hover:bg-zinc-800/50 transition-colors text-left",
                          isSelected && "bg-cyan-500/5"
                        )}
                      >
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: getModelColor(model.id) }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-zinc-200">
                              {model.displayName}
                            </span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-cyan-400" />
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {model.capabilities.slice(0, 3).map((cap) => (
                              <span
                                key={cap}
                                className="text-zinc-500"
                                title={cap}
                              >
                                {CAPABILITY_ICONS[cap]}
                              </span>
                            ))}
                            <span className="text-xs text-zinc-600 ml-1">
                              {getModelProvider(model.id)}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs text-zinc-500">
                            ${(model.inputCostPer1k * 1000).toFixed(1)}/M
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))}

              {/* Boost button */}
              <div className="p-3 border-t border-zinc-800/50">
                <Button
                  variant="glow"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setSelectedModels([
                      "claude-3-5-sonnet-20241022",
                      "gpt-4o",
                      "gemini-2.0-pro-exp",
                      "grok-3",
                      "deepseek-reasoner",
                    ]);
                    setEnsembleMode(true);
                    setOpen(false);
                  }}
                >
                  <Sparkles className="w-4 h-4" />
                  Boost with All LLMs
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
