/**
 * NexusForge Organism — Public API
 * 
 * Import everything from here:
 *   import { getOrganism, KnowledgeEngine, MemorySystem } from "@/organism";
 */

// Core
export { Organ, type OrganState, type OrganHealth, type OrganConfig } from "./core/organ";
export { Organism, getOrganism, type OrganismStatus } from "./core/supervisor";

// Nervous System
export {
  NervousSystem, getNervousSystem,
  type OrganEvent, type OrganEventType, type EventHandler,
} from "./nervous-system/event-bus";
export { FileWatcher } from "./nervous-system/file-watcher";

// Knowledge
export {
  KnowledgeEngine,
  type CodeSymbol, type FileIndex, type DependencyEdge, type CodebaseKnowledge,
} from "./knowledge/engine";

// Memory
export {
  MemorySystem,
  type Memory, type MemoryType, type MemoryQuery, type MemoryStats,
} from "./memory/system";

// Immune System
export {
  ImmuneSystem,
  type Threat, type ThreatLevel, type HealthReport,
} from "./immune-system/defender";
