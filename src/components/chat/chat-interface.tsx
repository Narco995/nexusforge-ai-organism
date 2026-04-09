"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useChat } from "ai/react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Mic, MicOff, Paperclip, Sparkles, Square,
  StopCircle, RotateCcw, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/stores/app-store";
import { ChatMessageBubble } from "./message-bubble";
import { ModelSelector } from "@/components/models/model-selector";
import { NeuralOrb } from "@/components/visualizer/neural-orb";
import { cn, getModelColor } from "@/lib/utils";

export function ChatInterface() {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const {
    messages, isStreaming, selectedModels, ensembleMode,
    voiceMode, toggleVoiceMode, agentState,
  } = useAppStore();

  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);

  const { append, stop, isLoading } = useChat({
    api: "/api/chat",
    body: {
      models: selectedModels,
      ensemble: ensembleMode,
    },
    onFinish: () => {
      useAppStore.getState().setStreaming(false);
    },
  });

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
    }
  }, [input]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = useCallback(async () => {
    if (!input.trim() || isLoading) return;

    const content = input.trim();
    setInput("");
    useAppStore.getState().addMessage({
      role: "user",
      content,
    });
    useAppStore.getState().setStreaming(true);

    await append({ role: "user", content });
  }, [input, isLoading, append]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Voice input via Web Speech API
  const toggleVoice = () => {
    if (!("webkitSpeechRecognition" in window)) return;

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      recognition.start();
      setIsListening(true);
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((r: any) => r[0].transcript)
          .join("");
        setInput(transcript);
      };
      recognition.onend = () => setIsListening(false);
    }
  };

  const handleSurprise = () => {
    setInput("Build me a stunning, viral-worthy SaaS landing page with dark mode, animated hero section, pricing tiers, testimonials carousel, and a newsletter signup. Make it production-ready and deployable.");
    setTimeout(() => handleSubmit(), 100);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto scroll-smooth">
        {messages.length === 0 ? (
          <EmptyState onSurprise={handleSurprise} />
        ) : (
          <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
            <AnimatePresence mode="popLayout">
              {messages.map((msg) => (
                <ChatMessageBubble key={msg.id} message={msg} />
              ))}
            </AnimatePresence>

            {/* Agent Progress */}
            {agentState.status !== "idle" && (
              <AgentProgressIndicator state={agentState} />
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-zinc-800/50 bg-zinc-950/80 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 py-4">
          {/* Model selector bar */}
          <div className="flex items-center gap-2 mb-3">
            <ModelSelector />
            {ensembleMode && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-500/10 border border-violet-500/30 text-violet-400 text-xs"
              >
                <Zap className="w-3 h-3" />
                Ensemble
              </motion.div>
            )}
          </div>

          {/* Input box */}
          <div className="relative flex items-end gap-2">
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe your app idea... NexusForge will build it."
                rows={1}
                className={cn(
                  "w-full resize-none rounded-2xl border bg-zinc-900/80 px-5 py-3.5 pr-12",
                  "text-zinc-100 placeholder-zinc-500",
                  "focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50",
                  "transition-all duration-200",
                  isLoading
                    ? "border-cyan-500/50 shadow-[0_0_20px_rgba(34,211,238,0.1)]"
                    : "border-zinc-700/50"
                )}
                disabled={isLoading}
              />
              {isLoading && (
                <div className="absolute right-4 bottom-3">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-5 h-5 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full"
                  />
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={toggleVoice}
                className={cn(
                  isListening && "text-red-400 bg-red-500/10"
                )}
                title="Voice input"
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </Button>

              <Button
                variant="ghost"
                size="icon-sm"
                title="Attach file"
              >
                <Paperclip className="w-4 h-4" />
              </Button>

              {isLoading ? (
                <Button
                  variant="destructive"
                  size="icon-sm"
                  onClick={stop}
                  title="Stop generation"
                >
                  <Square className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  variant="default"
                  size="icon-sm"
                  onClick={handleSubmit}
                  disabled={!input.trim()}
                  title="Send message"
                >
                  <Send className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>

          <p className="text-center text-zinc-600 text-xs mt-3">
            NexusForge AI can make mistakes. Verify critical code before deploying.
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Empty State ──────────────────────────────────────
function EmptyState({ onSurprise }: { onSurprise: () => void }) {
  const suggestions = [
    { icon: "🚀", label: "SaaS Landing Page", prompt: "Build a beautiful SaaS landing page with dark theme, pricing, and testimonials" },
    { icon: "📊", label: "Dashboard App", prompt: "Create a data analytics dashboard with charts, filters, and real-time updates" },
    { icon: "🛒", label: "E-Commerce Store", prompt: "Build an e-commerce storefront with product grid, cart, and checkout flow" },
    { icon: "💬", label: "Chat Application", prompt: "Create a real-time chat app with rooms, typing indicators, and message history" },
    { icon: "📝", label: "Blog Platform", prompt: "Build a blog platform with MDX support, categories, and author profiles" },
    { icon: "🔐", label: "Auth System", prompt: "Create a complete auth system with login, signup, password reset, and OAuth" },
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full px-4">
      <div className="w-48 h-48 mb-8 relative">
        <NeuralOrb isActive={false} />
        <div className="absolute inset-0 flex items-center justify-center">
          <Sparkles className="w-12 h-12 text-cyan-400/60" />
        </div>
      </div>

      <h2 className="text-3xl font-bold text-zinc-100 mb-2 text-center">
        What should we build today?
      </h2>
      <p className="text-zinc-500 mb-8 text-center max-w-md">
        Describe any web app idea in plain English. NexusForge AI plans, codes, tests, and deploys it.
      </p>

      {/* Suggestion cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-2xl w-full mb-6">
        {suggestions.map((s) => (
          <motion.button
            key={s.label}
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              const store = useAppStore.getState();
              store.addMessage({ role: "user", content: s.prompt });
            }}
            className="flex items-center gap-3 p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/50 hover:border-zinc-700 text-left transition-all group"
          >
            <span className="text-2xl">{s.icon}</span>
            <div>
              <div className="text-sm font-medium text-zinc-200 group-hover:text-zinc-100">
                {s.label}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5 line-clamp-1">
                {s.prompt}
              </div>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Surprise me */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onSurprise}
        className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-violet-500 to-cyan-500 text-white font-medium shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 transition-shadow"
      >
        <Sparkles className="w-5 h-5" />
        Surprise Me
      </motion.button>
    </div>
  );
}

// ── Agent Progress Indicator ─────────────────────────
function AgentProgressIndicator({ state }: { state: any }) {
  const phases = [
    { key: "planning", label: "Planning", icon: "📋" },
    { key: "coding", label: "Coding", icon: "💻" },
    { key: "reviewing", label: "Reviewing", icon: "🔍" },
    { key: "testing", label: "Testing", icon: "🧪" },
    { key: "complete", label: "Done", icon: "✅" },
  ];

  const currentIdx = phases.findIndex((p) => p.key === state.status);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/50"
    >
      <div className="flex items-center gap-4">
        {phases.map((phase, i) => (
          <div key={phase.key} className="flex items-center gap-2">
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm transition-all",
                i < currentIdx && "bg-green-500/20 text-green-400",
                i === currentIdx && "bg-cyan-500/20 text-cyan-400 ring-2 ring-cyan-500/50",
                i > currentIdx && "bg-zinc-800 text-zinc-600"
              )}
            >
              {phase.icon}
            </div>
            <span
              className={cn(
                "text-xs font-medium",
                i <= currentIdx ? "text-zinc-300" : "text-zinc-600"
              )}
            >
              {phase.label}
            </span>
            {i < phases.length - 1 && (
              <div
                className={cn(
                  "w-8 h-px",
                  i < currentIdx ? "bg-green-500/50" : "bg-zinc-800"
                )}
              />
            )}
          </div>
        ))}
      </div>

      {state.currentStep && (
        <p className="text-sm text-zinc-500 mt-3">{state.currentStep}</p>
      )}

      {state.progress > 0 && (
        <div className="mt-2 h-1 bg-zinc-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-cyan-500 to-violet-500"
            initial={{ width: 0 }}
            animate={{ width: `${state.progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      )}
    </motion.div>
  );
}
