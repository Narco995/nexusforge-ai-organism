"use client";

import { motion } from "framer-motion";
import { CreditCard, Check, Zap, Crown, Building } from "lucide-react";
import { Button } from "@/components/ui/button";

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "/month",
    icon: Zap,
    color: "zinc",
    features: [
      "50 generations / month",
      "3 models available",
      "1 project",
      "Community support",
      "Basic code export",
    ],
    cta: "Current Plan",
    disabled: true,
  },
  {
    name: "Pro",
    price: "$29",
    period: "/month",
    icon: Crown,
    color: "cyan",
    popular: true,
    features: [
      "Unlimited generations",
      "All 8+ LLM providers",
      "Ensemble mode",
      "Unlimited projects",
      "GitHub sync",
      "Priority support",
      "Voice mode",
      "Custom API keys",
    ],
    cta: "Upgrade to Pro",
    disabled: false,
  },
  {
    name: "Team",
    price: "$99",
    period: "/month",
    icon: Building,
    color: "violet",
    features: [
      "Everything in Pro",
      "5 team members",
      "Shared projects",
      "Role-based access",
      "Audit logs",
      "SSO integration",
      "Dedicated support",
      "Custom deployment",
    ],
    cta: "Start Team Plan",
    disabled: false,
  },
];

export default function BillingPage() {
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-zinc-100 mb-2">Choose Your Plan</h1>
          <p className="text-zinc-500">Unlock the full power of NexusForge AI</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {PLANS.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`relative p-6 rounded-2xl border transition-all ${
                plan.popular
                  ? "bg-zinc-900/80 border-cyan-500/30 shadow-[0_0_30px_rgba(34,211,238,0.1)]"
                  : "bg-zinc-900/50 border-zinc-800/50"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 text-xs font-medium text-white">
                  Most Popular
                </div>
              )}

              <div className={`w-12 h-12 rounded-xl bg-${plan.color}-500/10 flex items-center justify-center mb-4`}>
                <plan.icon className={`w-6 h-6 text-${plan.color}-400`} />
              </div>

              <h3 className="text-lg font-semibold text-zinc-100 mb-1">{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-3xl font-bold text-zinc-100">{plan.price}</span>
                <span className="text-sm text-zinc-500">{plan.period}</span>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm text-zinc-400">
                    <Check className="w-4 h-4 text-green-400 shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                variant={plan.popular ? "glow" : "outline"}
                className="w-full"
                disabled={plan.disabled}
              >
                {plan.cta}
              </Button>
            </motion.div>
          ))}
        </div>

        {/* Usage summary */}
        <div className="mt-12 p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/50">
          <h3 className="text-lg font-semibold text-zinc-100 mb-4">Current Usage</h3>
          <div className="grid grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-zinc-500 mb-1">Generations Used</p>
              <p className="text-2xl font-bold text-zinc-100">12 / 50</p>
              <div className="mt-2 h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full w-[24%] bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full" />
              </div>
            </div>
            <div>
              <p className="text-sm text-zinc-500 mb-1">Tokens Used</p>
              <p className="text-2xl font-bold text-zinc-100">84.2K</p>
            </div>
            <div>
              <p className="text-sm text-zinc-500 mb-1">Est. Cost</p>
              <p className="text-2xl font-bold text-zinc-100">$2.41</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
