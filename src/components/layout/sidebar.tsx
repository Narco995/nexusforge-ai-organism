"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, FolderOpen, BookOpen, Settings, CreditCard,
  ChevronLeft, ChevronRight, Sparkles, Layout,
  Users, Rocket, HelpCircle, Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NeuralOrb } from "@/components/visualizer/neural-orb";
import { useAppStore } from "@/stores/app-store";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", icon: Layout, label: "Dashboard" },
  { href: "/dashboard/projects", icon: FolderOpen, label: "Projects" },
  { href: "/dashboard/knowledge", icon: BookOpen, label: "Knowledge Base" },
  { href: "/dashboard/settings", icon: Settings, label: "Settings" },
  { href: "/dashboard/billing", icon: CreditCard, label: "Billing" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar, agentState } = useAppStore();
  const isActive = agentState.status !== "idle";

  return (
    <motion.aside
      animate={{ width: sidebarOpen ? 260 : 72 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className="h-full bg-zinc-950/50 border-r border-zinc-800/50 flex flex-col overflow-hidden"
    >
      {/* Logo / Orb */}
      <div className={cn(
        "flex items-center gap-3 px-4 h-16 border-b border-zinc-800/50",
        !sidebarOpen && "justify-center"
      )}>
        <div className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-cyan-500 to-violet-500 relative">
          <NeuralOrb isActive={isActive} />
        </div>
        <AnimatePresence>
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex flex-col"
            >
              <span className="text-sm font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                NEXUSFORGE
              </span>
              <span className="text-[10px] text-zinc-600 -mt-0.5">AI</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* New Chat */}
      <div className="p-3">
        <Button
          variant="default"
          size={sidebarOpen ? "default" : "icon"}
          className={cn("w-full", !sidebarOpen && "mx-auto")}
          asChild
        >
          <Link href="/dashboard">
            <Plus className="w-4 h-4" />
            {sidebarOpen && <span>New Project</span>}
          </Link>
        </Button>
      </div>

      {/* Search */}
      {sidebarOpen && (
        <div className="px-3 mb-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900/50 border border-zinc-800/50 text-zinc-500 text-sm">
            <Search className="w-4 h-4" />
            <span>Search projects...</span>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-2 py-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href ||
            (item.href !== "/dashboard" && pathname?.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm",
                active
                  ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                  : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50",
                !sidebarOpen && "justify-center"
              )}
            >
              <item.icon className="w-4.5 h-4.5 shrink-0" />
              <AnimatePresence>
                {sidebarOpen && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="p-3 border-t border-zinc-800/50 space-y-2">
        {sidebarOpen && (
          <>
            <Link
              href="/onboarding"
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 text-sm transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              Help & Docs
            </Link>
            <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500/10 to-violet-500/10 border border-cyan-500/20">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-xs font-medium text-cyan-400">Pro Plan</span>
              </div>
              <p className="text-[11px] text-zinc-500">
                Unlimited generations
              </p>
            </div>
          </>
        )}
        <button
          onClick={toggleSidebar}
          className="w-full flex items-center justify-center py-2 rounded-xl text-zinc-600 hover:text-zinc-400 hover:bg-zinc-800/50 transition-colors"
        >
          {sidebarOpen ? (
            <ChevronLeft className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </button>
      </div>
    </motion.aside>
  );
}
