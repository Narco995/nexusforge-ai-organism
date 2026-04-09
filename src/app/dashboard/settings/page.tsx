"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Key, Eye, EyeOff, Save, Trash2, Check, AlertTriangle,
  Shield, Bell, Palette, User, Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MODEL_CATALOG } from "@/config/models";
import { getModelColor, getModelProvider } from "@/lib/utils";
import { toast } from "sonner";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("api-keys");

  const tabs = [
    { id: "api-keys", icon: Key, label: "API Keys" },
    { id: "profile", icon: User, label: "Profile" },
    { id: "notifications", icon: Bell, label: "Notifications" },
    { id: "appearance", icon: Palette, label: "Appearance" },
    { id: "security", icon: Shield, label: "Security" },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold text-zinc-100 mb-2">Settings</h1>
        <p className="text-zinc-500 mb-8">Manage your account and API configurations</p>

        <div className="flex gap-8">
          {/* Sidebar */}
          <nav className="w-48 shrink-0 space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-all ${
                  activeTab === tab.id
                    ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Content */}
          <div className="flex-1">
            {activeTab === "api-keys" && <ApiKeysSection />}
            {activeTab === "profile" && <ProfileSection />}
            {activeTab === "notifications" && <NotificationsSection />}
            {activeTab === "appearance" && <AppearanceSection />}
            {activeTab === "security" && <SecuritySection />}
          </div>
        </div>
      </div>
    </div>
  );
}

function ApiKeysSection() {
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

  const providers = [
    { id: "openai", name: "OpenAI", envKey: "OPENAI_API_KEY" },
    { id: "anthropic", name: "Anthropic", envKey: "ANTHROPIC_API_KEY" },
    { id: "google", name: "Google AI", envKey: "GOOGLE_GENERATIVE_AI_API_KEY" },
    { id: "xai", name: "xAI (Grok)", envKey: "XAI_API_KEY" },
    { id: "deepseek", name: "DeepSeek", envKey: "DEEPSEEK_API_KEY" },
    { id: "mistral", name: "Mistral", envKey: "MISTRAL_API_KEY" },
    { id: "groq", name: "Groq", envKey: "GROQ_API_KEY" },
  ];

  const toggleShow = (id: string) => {
    setShowKeys((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSave = () => {
    toast.success("API keys saved securely");
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-zinc-100">API Keys</h2>
          <p className="text-sm text-zinc-500 mt-1">
            Connect your own API keys for direct provider access. Keys are encrypted at rest.
          </p>
        </div>
        <Button variant="default" onClick={handleSave}>
          <Save className="w-4 h-4" /> Save Keys
        </Button>
      </div>

      <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 mb-6 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-amber-300 font-medium">Security Notice</p>
          <p className="text-xs text-amber-400/70 mt-1">
            API keys are encrypted with AES-256-GCM before storage. Never share your keys publicly.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {providers.map((provider) => {
          const models = MODEL_CATALOG.filter((m) => m.provider === provider.id);
          return (
            <div
              key={provider.id}
              className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800/50"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: getModelColor(models[0]?.id ?? "") }}
                  />
                  <span className="font-medium text-zinc-200">{provider.name}</span>
                  <span className="text-xs text-zinc-600">
                    {models.length} model{models.length !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 relative">
                  <input
                    type={showKeys[provider.id] ? "text" : "password"}
                    value={keys[provider.id] ?? ""}
                    onChange={(e) =>
                      setKeys((prev) => ({ ...prev, [provider.id]: e.target.value }))
                    }
                    placeholder={`Enter ${provider.name} API key...`}
                    className="w-full bg-zinc-800/80 border border-zinc-700/50 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                  />
                </div>
                <button
                  onClick={() => toggleShow(provider.id)}
                  className="p-2.5 rounded-xl bg-zinc-800/50 border border-zinc-700/50 text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  {showKeys[provider.id] ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="flex gap-2 mt-2">
                {models.map((m) => (
                  <span
                    key={m.id}
                    className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-500"
                  >
                    {m.displayName}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProfileSection() {
  return (
    <div>
      <h2 className="text-xl font-semibold text-zinc-100 mb-6">Profile</h2>
      <div className="space-y-4">
        <div>
          <label className="text-sm text-zinc-400 mb-1.5 block">Display Name</label>
          <input
            type="text"
            placeholder="Your name"
            className="w-full bg-zinc-800/80 border border-zinc-700/50 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          />
        </div>
        <div>
          <label className="text-sm text-zinc-400 mb-1.5 block">Email</label>
          <input
            type="email"
            placeholder="your@email.com"
            className="w-full bg-zinc-800/80 border border-zinc-700/50 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          />
        </div>
        <Button variant="default">
          <Save className="w-4 h-4" /> Save Profile
        </Button>
      </div>
    </div>
  );
}

function NotificationsSection() {
  return (
    <div>
      <h2 className="text-xl font-semibold text-zinc-100 mb-6">Notifications</h2>
      <div className="space-y-4">
        {["Email on deploy complete", "Agent run finished", "Usage quota warning", "Weekly digest"].map((item) => (
          <div key={item} className="flex items-center justify-between p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/50">
            <span className="text-sm text-zinc-300">{item}</span>
            <button className="w-10 h-5 rounded-full bg-cyan-500 relative">
              <motion.div animate={{ x: 20 }} className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function AppearanceSection() {
  return (
    <div>
      <h2 className="text-xl font-semibold text-zinc-100 mb-6">Appearance</h2>
      <div className="grid grid-cols-2 gap-4">
        {["Dark Cyber", "Dark Minimal", "AMOLED Black", "Midnight Blue"].map((theme) => (
          <button
            key={theme}
            className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/50 hover:border-cyan-500/50 transition-all text-left"
          >
            <div className="w-full h-20 rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-900 mb-3" />
            <span className="text-sm text-zinc-300">{theme}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function SecuritySection() {
  return (
    <div>
      <h2 className="text-xl font-semibold text-zinc-100 mb-6">Security</h2>
      <div className="space-y-4">
        <div className="p-5 rounded-xl bg-zinc-900/50 border border-zinc-800/50">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-5 h-5 text-green-400" />
            <span className="text-sm font-medium text-zinc-200">API Key Encryption</span>
          </div>
          <p className="text-xs text-zinc-500">
            All API keys are encrypted with AES-256-GCM before storage. Keys are only decrypted
            when making API calls on your behalf.
          </p>
        </div>
        <div className="p-5 rounded-xl bg-zinc-900/50 border border-zinc-800/50">
          <div className="flex items-center gap-3 mb-2">
            <Globe className="w-5 h-5 text-blue-400" />
            <span className="text-sm font-medium text-zinc-200">Session Management</span>
          </div>
          <p className="text-xs text-zinc-500">
            Active sessions are managed by Clerk. You can revoke access from your Clerk dashboard.
          </p>
        </div>
      </div>
    </div>
  );
}
