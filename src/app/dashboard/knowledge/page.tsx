"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen, Plus, FileText, Globe, Code2, StickyNote,
  Search, Trash2, Upload, Link as LinkIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface KnowledgeItem {
  id: string;
  type: "document" | "code" | "url" | "note";
  content: string;
  title: string;
  createdAt: string;
}

export default function KnowledgePage() {
  const [items, setItems] = useState<KnowledgeItem[]>([
    {
      id: "1",
      type: "document",
      title: "Project Architecture",
      content: "The system uses a microservices architecture with Next.js frontend...",
      createdAt: new Date().toISOString(),
    },
    {
      id: "2",
      type: "url",
      title: "Next.js 15 Documentation",
      content: "https://nextjs.org/docs",
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ]);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const filtered = items.filter((item) => {
    if (activeFilter && item.type !== activeFilter) return false;
    if (search && !item.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const typeIcons = {
    document: FileText,
    code: Code2,
    url: Globe,
    note: StickyNote,
  };

  const typeColors = {
    document: "blue",
    code: "green",
    url: "violet",
    note: "amber",
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-zinc-100">Knowledge Base</h1>
            <p className="text-zinc-500 mt-1">
              Feed context to the AI agent — documents, URLs, code, and notes
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Upload className="w-4 h-4" /> Upload
            </Button>
            <Button variant="default" size="sm">
              <Plus className="w-4 h-4" /> Add Entry
            </Button>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search knowledge base..."
              className="w-full bg-zinc-900/80 border border-zinc-800/50 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
            />
          </div>
          <div className="flex gap-1">
            {[null, "document", "url", "code", "note"].map((filter) => (
              <button
                key={filter ?? "all"}
                onClick={() => setActiveFilter(filter)}
                className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  activeFilter === filter
                    ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
                }`}
              >
                {filter ?? "All"}
              </button>
            ))}
          </div>
        </div>

        {/* Items */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <BookOpen className="w-12 h-12 text-zinc-700 mb-4" />
              <h3 className="text-lg font-medium text-zinc-300 mb-2">No entries found</h3>
              <p className="text-zinc-500">Add documents, URLs, or notes to build your knowledge base</p>
            </div>
          ) : (
            filtered.map((item, i) => {
              const Icon = typeIcons[item.type];
              const color = typeColors[item.type];
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="group flex items-start gap-4 p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/50 hover:border-zinc-700 transition-all"
                >
                  <div className={`w-10 h-10 rounded-xl bg-${color}-500/10 flex items-center justify-center shrink-0`}>
                    <Icon className={`w-5 h-5 text-${color}-400`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-medium text-zinc-200">{item.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full bg-${color}-500/10 text-${color}-400`}>
                        {item.type}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 line-clamp-2">{item.content}</p>
                    <p className="text-xs text-zinc-600 mt-1">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => setItems(items.filter((x) => x.id !== item.id))}
                    className="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-red-500/10 text-zinc-600 hover:text-red-400 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
