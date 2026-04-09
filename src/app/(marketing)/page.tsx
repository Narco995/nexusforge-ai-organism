"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight, Sparkles, Zap, Code2, Brain, Rocket,
  Shield, Globe, GitBranch, Eye, Layers, Users,
  ChevronRight, Play, Star, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NeuralOrb } from "@/components/visualizer/neural-orb";

const FEATURES = [
  {
    icon: Brain,
    title: "God-Tier Multi-LLM Fusion",
    description: "Simultaneously calls Claude, GPT-4o, Grok, Gemini, DeepSeek and more. Intelligent routing picks the best model for every task. Ensemble mode runs 5 models at once and picks the winner.",
    gradient: "from-cyan-400 to-blue-500",
  },
  {
    icon: Code2,
    title: "True Agentic Software Engineer",
    description: "Not a chatbot — a real engineering agent. Plans architecture, writes code, runs tests, reviews itself, iterates until perfect. ReAct + PDCA loop built in.",
    gradient: "from-violet-400 to-purple-500",
  },
  {
    icon: Rocket,
    title: "Idea → Deployed App in Minutes",
    description: "Describe any web app in plain English. Get a complete Next.js codebase with auth, database, payments, and one-click Vercel deployment.",
    gradient: "from-pink-400 to-rose-500",
  },
  {
    icon: Eye,
    title: "Live Preview Sandbox",
    description: "See your app come to life in real-time. Split-screen view with chat, code editor, and live preview. Edit anything, iterate instantly.",
    gradient: "from-amber-400 to-orange-500",
  },
  {
    icon: GitBranch,
    title: "GitHub Sync & Version Control",
    description: "Every project auto-syncs to GitHub. Full version history, branch management, and CI/CD templates included.",
    gradient: "from-green-400 to-emerald-500",
  },
  {
    icon: Shield,
    title: "Enterprise-Grade Security",
    description: "API keys encrypted at rest. SOC 2 compliant infrastructure. Rate limiting, abuse protection, and audit logs built in.",
    gradient: "from-slate-400 to-zinc-500",
  },
];

const MODELS = [
  { name: "Claude 3.5", provider: "Anthropic", color: "#D97706" },
  { name: "GPT-4o", provider: "OpenAI", color: "#10B981" },
  { name: "Grok-3", provider: "xAI", color: "#EF4444" },
  { name: "Gemini 2.0", provider: "Google", color: "#3B82F6" },
  { name: "DeepSeek R1", provider: "DeepSeek", color: "#8B5CF6" },
  { name: "Llama 4", provider: "Meta", color: "#06B6D4" },
  { name: "Mistral Large", provider: "Mistral", color: "#F97316" },
  { name: "Qwen 2.5", provider: "Alibaba", color: "#EC4899" },
];

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 overflow-x-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 glass">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg overflow-hidden bg-gradient-to-br from-cyan-500 to-violet-500 relative">
              <NeuralOrb isActive={false} />
            </div>
            <span className="font-bold text-lg gradient-text">NEXUSFORGE</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm text-zinc-400">
            <Link href="#features" className="hover:text-zinc-100 transition-colors">Features</Link>
            <Link href="#models" className="hover:text-zinc-100 transition-colors">Models</Link>
            <Link href="#pricing" className="hover:text-zinc-100 transition-colors">Pricing</Link>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/auth/sign-in">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link href="/auth/sign-up">
              <Button size="sm">Get Started <ArrowRight className="w-4 h-4" /></Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative min-h-screen flex flex-col items-center justify-center pt-16 px-6">
        <div className="absolute inset-0 bg-grid opacity-20" />
        <div className="absolute inset-0 bg-radial-gradient" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] opacity-30">
          {mounted && <NeuralOrb isActive={true} />}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 text-center max-w-4xl"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm mb-8"
          >
            <Sparkles className="w-4 h-4" />
            The World's Most Powerful AI Software Engineer
          </motion.div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-6">
            <span className="block text-zinc-100">Your idea.</span>
            <span className="block gradient-text">Instantly built.</span>
          </h1>

          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Describe any app in plain English. NexusForge AI plans, codes, tests, and deploys
            it — using 8+ of the world's most powerful LLMs simultaneously.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/auth/sign-up">
              <Button size="xl" variant="glow">
                Start Building Free <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <Button size="xl" variant="neon">
              <Play className="w-5 h-5" /> Watch Demo
            </Button>
          </div>

          <p className="text-xs text-zinc-600 mt-6">
            No credit card required · Free tier includes 50 generations/month
          </p>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <ChevronRight className="w-6 h-6 text-zinc-600 rotate-90" />
        </motion.div>
      </section>

      {/* Model Parade */}
      <section id="models" className="py-24 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              Every <span className="gradient-text">powerful LLM</span>, unified
            </h2>
            <p className="text-zinc-500 max-w-xl mx-auto">
              NexusForge doesn't just use one AI. It orchestrates the best models on Earth
              with intelligent routing, parallel execution, and ensemble voting.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {MODELS.map((model, i) => (
              <motion.div
                key={model.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="flex flex-col items-center p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/50 hover:border-zinc-700 transition-all group"
              >
                <div
                  className="w-10 h-10 rounded-full mb-3"
                  style={{ backgroundColor: model.color }}
                />
                <span className="text-sm font-medium text-zinc-200 group-hover:text-zinc-100">
                  {model.name}
                </span>
                <span className="text-xs text-zinc-600">{model.provider}</span>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-500/10 border border-violet-500/20">
              <Zap className="w-4 h-4 text-violet-400" />
              <span className="text-sm text-violet-300">
                Ensemble Mode: Run all 8 simultaneously, best answer wins
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">
              Not a chatbot. <span className="gradient-text">An engineering team.</span>
            </h2>
            <p className="text-zinc-500 max-w-xl mx-auto">
              NexusForge is a true agentic system that thinks, plans, codes, tests,
              and deploys — just like the best engineering team you've ever worked with.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 rounded-2xl bg-zinc-900/30 border border-zinc-800/50 hover:border-zinc-700/50 transition-all group"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4`}>
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-zinc-100 mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-zinc-500 leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 relative">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-5xl font-bold mb-6">
              Ready to build the <span className="gradient-text">impossible</span>?
            </h2>
            <p className="text-zinc-500 mb-8 text-lg">
              Join thousands of founders, engineers, and creators who are building
              the future with NexusForge AI.
            </p>
            <Link href="/auth/sign-up">
              <Button size="xl" variant="glow">
                Start Building Now <Rocket className="w-5 h-5" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800/50 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md overflow-hidden bg-gradient-to-br from-cyan-500 to-violet-500 relative">
              <NeuralOrb isActive={false} />
            </div>
            <span className="text-sm font-bold gradient-text">NEXUSFORGE AI</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-zinc-600">
            <Link href="/privacy" className="hover:text-zinc-400">Privacy</Link>
            <Link href="/terms" className="hover:text-zinc-400">Terms</Link>
            <Link href="/docs" className="hover:text-zinc-400">Docs</Link>
            <Link href="https://github.com" className="hover:text-zinc-400">GitHub</Link>
          </div>
          <p className="text-xs text-zinc-700">© 2026 NexusForge AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
