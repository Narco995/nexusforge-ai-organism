import { NextResponse } from "next/server";
import { MODEL_CATALOG, getModelsByCapability, getModelsByTier } from "@/config/models";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const capability = searchParams.get("capability");
  const tier = searchParams.get("tier");
  const search = searchParams.get("q");

  let models = MODEL_CATALOG;

  if (capability) {
    models = getModelsByCapability(capability as any);
  }

  if (tier) {
    models = models.filter(m => m.tier === tier);
  }

  if (search) {
    const q = search.toLowerCase();
    models = models.filter(m =>
      m.displayName.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q) ||
      m.provider.includes(q)
    );
  }

  // Check which providers have API keys configured
  const availableProviders = new Set<string>();
  if (process.env.OPENAI_API_KEY) availableProviders.add("openai");
  if (process.env.ANTHROPIC_API_KEY) availableProviders.add("anthropic");
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) availableProviders.add("google");
  if (process.env.XAI_API_KEY) availableProviders.add("xai");
  if (process.env.DEEPSEEK_API_KEY) availableProviders.add("deepseek");
  if (process.env.MISTRAL_API_KEY) availableProviders.add("mistral");
  if (process.env.GROQ_API_KEY) availableProviders.add("groq");

  const enriched = models.map(m => ({
    ...m,
    available: availableProviders.has(m.provider),
  }));

  return NextResponse.json({
    models: enriched,
    totalModels: enriched.length,
    availableProviders: Array.from(availableProviders),
  });
}
