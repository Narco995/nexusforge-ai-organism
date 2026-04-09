"use client";

import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold gradient-text mb-2">Welcome back</h1>
          <p className="text-zinc-500">Sign in to NexusForge AI</p>
        </div>
        <SignIn
          appearance={{
            elements: {
              rootBox: "mx-auto",
              card: "bg-zinc-900/80 border border-zinc-800/50 shadow-2xl",
              headerTitle: "text-zinc-100",
              headerSubtitle: "text-zinc-500",
              socialButtonsBlockButton: "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700",
              formFieldLabel: "text-zinc-400",
              formFieldInput: "bg-zinc-800 border-zinc-700 text-zinc-100",
              formButtonPrimary: "bg-gradient-to-r from-cyan-500 to-blue-500",
              footerActionLink: "text-cyan-400",
            },
          }}
        />
      </div>
    </div>
  );
}
