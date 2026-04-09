"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FolderOpen, Plus, Clock, Rocket, Code2,
  ArrowRight, Trash2, MoreHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface Project {
  id: string;
  name: string;
  description: string;
  framework: string;
  status: string;
  updatedAt: string;
  deployedUrl?: string;
}

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulated projects for the initial render
    setProjects([
      {
        id: "1",
        name: "SaaS Landing",
        description: "Modern landing page with pricing and testimonials",
        framework: "nextjs",
        status: "active",
        updatedAt: new Date().toISOString(),
      },
      {
        id: "2",
        name: "E-Commerce Store",
        description: "Full storefront with cart and checkout",
        framework: "nextjs",
        status: "draft",
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ]);
    setLoading(false);
  }, []);

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-3xl font-bold text-zinc-100">Projects</h1>
            <p className="text-zinc-500 mt-1">Your AI-generated applications</p>
          </div>
          <Button variant="glow" size="lg">
            <Plus className="w-5 h-5" /> New Project
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: "Total Projects", value: projects.length, icon: FolderOpen, color: "cyan" },
            { label: "Deployed", value: projects.filter(p => p.status === "active").length, icon: Rocket, color: "green" },
            { label: "In Progress", value: projects.filter(p => p.status === "draft").length, icon: Clock, color: "amber" },
            { label: "Lines Generated", value: "12.4K", icon: Code2, color: "violet" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800/50"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-xl bg-${stat.color}-500/10 flex items-center justify-center`}>
                  <stat.icon className={`w-5 h-5 text-${stat.color}-400`} />
                </div>
              </div>
              <p className="text-2xl font-bold text-zinc-100">{stat.value}</p>
              <p className="text-xs text-zinc-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Projects Grid */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-2xl skeleton" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <FolderOpen className="w-12 h-12 text-zinc-700 mb-4" />
            <h3 className="text-lg font-medium text-zinc-300 mb-2">No projects yet</h3>
            <p className="text-zinc-500 mb-6">Start by describing your app idea in the chat</p>
            <Button variant="default">
              <Plus className="w-4 h-4" /> Create Your First Project
            </Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project, i) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="group p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/50 hover:border-zinc-700 transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 flex items-center justify-center">
                    <Code2 className="w-6 h-6 text-cyan-400" />
                  </div>
                  <button className="text-zinc-600 hover:text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="text-lg font-semibold text-zinc-100 mb-1">{project.name}</h3>
                <p className="text-sm text-zinc-500 mb-4 line-clamp-2">{project.description}</p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      project.status === "active"
                        ? "bg-green-500/10 text-green-400"
                        : "bg-amber-500/10 text-amber-400"
                    }`}>
                      {project.status}
                    </span>
                    <span className="text-xs text-zinc-600">{project.framework}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-cyan-400 transition-colors" />
                </div>

                {project.deployedUrl && (
                  <div className="mt-3 pt-3 border-t border-zinc-800/50">
                    <a
                      href={project.deployedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
                    >
                      <Rocket className="w-3 h-3" /> Live deployment
                    </a>
                  </div>
                )}
              </motion.div>
            ))}

            {/* New Project Card */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="p-6 rounded-2xl border-2 border-dashed border-zinc-800 hover:border-zinc-700 flex flex-col items-center justify-center min-h-[200px] transition-colors group"
            >
              <div className="w-12 h-12 rounded-xl bg-zinc-800/50 flex items-center justify-center mb-3 group-hover:bg-cyan-500/10 transition-colors">
                <Plus className="w-6 h-6 text-zinc-600 group-hover:text-cyan-400 transition-colors" />
              </div>
              <span className="text-sm text-zinc-500 group-hover:text-zinc-400">
                New Project
              </span>
            </motion.button>
          </div>
        )}
      </div>
    </div>
  );
}
