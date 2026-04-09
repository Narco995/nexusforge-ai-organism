/**
 * Organism Initializer
 * 
 * Call this on server startup to boot the organism.
 * In Next.js, this runs once per server process.
 */

import { getOrganism } from "./index";

let initialized = false;

export async function initOrganism(projectRoot?: string) {
  if (initialized) return;
  initialized = true;

  try {
    const organism = getOrganism();
    await organism.boot(projectRoot);
    console.log("[NexusForge] Organism alive ✓");

    // Graceful shutdown
    const shutdown = async () => {
      console.log("[NexusForge] Organism shutting down...");
      await organism.shutdown();
      process.exit(0);
    };

    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
  } catch (err) {
    console.error("[NexusForge] Organism failed to boot:", err);
  }
}
