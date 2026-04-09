"use client";

import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check, User, Bot, Wrench, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { cn, getModelColor, getModelProvider } from "@/lib/utils";

interface MessageBubbleProps {
  message: {
    id: string;
    role: string;
    content: string;
    model?: string;
    tokensUsed?: number;
    timestamp: Date;
  };
}

export function ChatMessageBubble({ message }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";
  const isTool = message.role === "tool";

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "group flex gap-4 px-4 py-4 rounded-2xl transition-colors",
        isUser && "bg-zinc-900/40",
        !isUser && !isTool && "bg-transparent",
        isTool && "bg-amber-500/5 border border-amber-500/10"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "shrink-0 w-9 h-9 rounded-xl flex items-center justify-center",
          isUser && "bg-zinc-700",
          !isUser && !isTool && "bg-gradient-to-br from-cyan-500 to-violet-500",
          isTool && "bg-amber-500/20"
        )}
      >
        {isUser ? (
          <User className="w-4 h-4 text-zinc-300" />
        ) : isTool ? (
          <Wrench className="w-4 h-4 text-amber-400" />
        ) : (
          <Bot className="w-4 h-4 text-white" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium text-zinc-300">
            {isUser ? "You" : isTool ? "Tool" : "NexusForge"}
          </span>
          {!isUser && message.model && (
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{
                backgroundColor: `${getModelColor(message.model)}15`,
                color: getModelColor(message.model),
                border: `1px solid ${getModelColor(message.model)}30`,
              }}
            >
              {message.model}
            </span>
          )}
          {!isUser && message.tokensUsed ? (
            <span className="text-xs text-zinc-600">
              {message.tokensUsed.toLocaleString()} tokens
            </span>
          ) : null}
        </div>

        <div className="prose prose-invert prose-sm max-w-none">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code({ className, children, ...props }) {
                const match = /language-(\w+)/.exec(className ?? "");
                const isInline = !match;

                if (isInline) {
                  return (
                    <code
                      className="bg-zinc-800/80 text-cyan-300 px-1.5 py-0.5 rounded-md text-[13px]"
                      {...props}
                    >
                      {children}
                    </code>
                  );
                }

                return (
                  <div className="relative group/code my-4">
                    <div className="flex items-center justify-between px-4 py-2 bg-zinc-900 rounded-t-xl border border-zinc-800 border-b-0">
                      <span className="text-xs text-zinc-500 font-mono">
                        {match[1]}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(String(children));
                        }}
                        className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                      >
                        Copy
                      </button>
                    </div>
                    <pre className="!mt-0 !rounded-t-none bg-zinc-900/80 border border-zinc-800 overflow-x-auto">
                      <code className={className} {...props}>
                        {children}
                      </code>
                    </pre>
                  </div>
                );
              },
              pre({ children }) {
                return <>{children}</>;
              },
              a({ href, children }) {
                return (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 underline decoration-cyan-500/30"
                  >
                    {children}
                  </a>
                );
              },
              table({ children }) {
                return (
                  <div className="overflow-x-auto my-4 rounded-xl border border-zinc-800">
                    <table className="w-full">{children}</table>
                  </div>
                );
              },
              th({ children }) {
                return (
                  <th className="px-4 py-2 bg-zinc-900 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider border-b border-zinc-800">
                    {children}
                  </th>
                );
              },
              td({ children }) {
                return (
                  <td className="px-4 py-2 text-sm text-zinc-300 border-b border-zinc-800/50">
                    {children}
                  </td>
                );
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>

        {/* Copy button */}
        <button
          onClick={handleCopy}
          className="opacity-0 group-hover:opacity-100 mt-2 text-zinc-600 hover:text-zinc-400 transition-all"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-green-400" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </motion.div>
  );
}
