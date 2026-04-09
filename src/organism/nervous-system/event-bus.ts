/**
 * ═══════════════════════════════════════════════════════════
 *  NEXUSFORGE ORGANISM — Nervous System (Event Bus)
 * ═══════════════════════════════════════════════════════════
 * 
 * The nervous system connects all organs of the organism.
 * Every change — file edit, git commit, test result, deployment —
 * propagates as a nerve impulse through the system.
 * 
 * Events are typed, timestamped, and traceable.
 * Organs subscribe to events they care about.
 * The organism feels its environment in real-time.
 */

import { EventEmitter } from "events";

// ── Event Types ──────────────────────────────────────

export type OrganEventType =
  // File system events
  | "fs:file-created"
  | "fs:file-modified"
  | "fs:file-deleted"
  | "fs:directory-created"
  | "fs:directory-deleted"
  // Git events
  | "git:commit"
  | "git:branch-created"
  | "git:branch-switched"
  | "git:merge"
  | "git:push"
  | "git:pull"
  | "git:conflict"
  // Code analysis events
  | "code:ast-parsed"
  | "code:dependency-changed"
  | "code:import-added"
  | "code:import-removed"
  | "code:type-error"
  | "code:lint-error"
  // Test events
  | "test:started"
  | "test:passed"
  | "test:failed"
  | "test:coverage-changed"
  // Build events
  | "build:started"
  | "build:success"
  | "build:failed"
  // Deploy events
  | "deploy:started"
  | "deploy:success"
  | "deploy:failed"
  // Agent events
  | "agent:task-started"
  | "agent:task-completed"
  | "agent:task-failed"
  | "agent:decision-made"
  | "agent:reflection"
  // Knowledge events
  | "knowledge:indexed"
  | "knowledge:updated"
  | "knowledge:query"
  // Memory events
  | "memory:stored"
  | "memory:retrieved"
  | "memory:consolidated"
  // Health events
  | "health:check"
  | "health:warning"
  | "health:critical"
  | "health:recovered"
  // Organism lifecycle
  | "organism:heartbeat"
  | "organism:wake"
  | "organism:sleep"
  | "organism:evolve";

export interface OrganEvent<T = unknown> {
  type: OrganEventType;
  source: string;       // Which organ emitted this
  timestamp: number;
  payload: T;
  correlationId?: string; // Link related events
  priority: "low" | "normal" | "high" | "critical";
}

export type EventHandler<T = unknown> = (event: OrganEvent<T>) => void | Promise<void>;

// ── Nervous System ───────────────────────────────────

export class NervousSystem {
  private emitter: EventEmitter;
  private eventLog: OrganEvent[] = [];
  private readonly maxLogSize: number;
  private subscriptions: Map<string, Set<OrganEventType>> = new Map();
  private interceptors: Array<(event: OrganEvent) => OrganEvent | null> = [];

  constructor(options?: { maxLogSize?: number }) {
    this.emitter = new EventEmitter();
    this.emitter.setMaxListeners(100); // Many organs can listen
    this.maxLogSize = options?.maxLogSize ?? 10_000;
  }

  /**
   * Emit a nerve impulse — an event propagates through the organism.
   */
  emit<T = unknown>(event: OrganEvent<T>): void {
    // Run interceptors first (can transform or suppress events)
    let processedEvent: OrganEvent<T> | null = event;
    for (const interceptor of this.interceptors) {
      processedEvent = interceptor(processedEvent) as OrganEvent<T> | null;
      if (!processedEvent) return; // Interceptor suppressed the event
    }

    // Log the event
    this.eventLog.push(processedEvent);
    if (this.eventLog.length > this.maxLogSize) {
      this.eventLog = this.eventLog.slice(-this.maxLogSize);
    }

    // Emit to all listeners
    this.emitter.emit(processedEvent.type, processedEvent);
    this.emitter.emit("*", processedEvent); // Wildcard listeners
  }

  /**
   * Subscribe to specific event types.
   */
  on<T = unknown>(type: OrganEventType | "*", handler: EventHandler<T>): () => void {
    const wrappedHandler = (event: OrganEvent<T>) => handler(event);

    if (type === "*") {
      this.emitter.on("*", wrappedHandler as (...args: unknown[]) => void);
      return () => this.emitter.off("*", wrappedHandler as (...args: unknown[]) => void);
    }

    this.emitter.on(type, wrappedHandler as (...args: unknown[]) => void);
    return () => this.emitter.off(type, wrappedHandler as (...args: unknown[]) => void);
  }

  /**
   * Subscribe to an event type once.
   */
  once<T = unknown>(type: OrganEventType, handler: EventHandler<T>): () => void {
    const wrappedHandler = (event: OrganEvent<T>) => handler(event);
    this.emitter.once(type, wrappedHandler as (...args: unknown[]) => void);
    return () => this.emitter.off(type, wrappedHandler as (...args: unknown[]) => void);
  }

  /**
   * Register an organ with the nervous system.
   * Returns a typed emit/subscribe interface scoped to that organ.
   */
  registerOrgan(name: string) {
    this.subscriptions.set(name, new Set());

    return {
      emit: <T>(type: OrganEventType, payload: T, priority: OrganEvent["priority"] = "normal") => {
        this.emit<T>({ type, source: name, timestamp: Date.now(), payload, priority });
      },
      on: <T>(type: OrganEventType | "*", handler: EventHandler<T>) => {
        this.subscriptions.get(name)?.add(type as OrganEventType);
        return this.on<T>(type, handler);
      },
      once: <T>(type: OrganEventType, handler: EventHandler<T>) => {
        return this.once<T>(type, handler);
      },
      getName: () => name,
    };
  }

  /**
   * Add an interceptor that can transform or suppress events.
   */
  addInterceptor(fn: (event: OrganEvent) => OrganEvent | null): void {
    this.interceptors.push(fn);
  }

  /**
   * Get recent events, optionally filtered.
   */
  getRecentEvents(options?: {
    type?: OrganEventType;
    source?: string;
    since?: number;
    limit?: number;
  }): OrganEvent[] {
    let events = this.eventLog;

    if (options?.type) {
      events = events.filter(e => e.type === options.type);
    }
    if (options?.source) {
      events = events.filter(e => e.source === options.source);
    }
    if (options?.since !== undefined) {
      events = events.filter(e => e.timestamp >= options.since!);
    }
    if (options?.limit) {
      events = events.slice(-options.limit);
    }

    return events;
  }

  /**
   * Get a count of events by type (for health monitoring).
   */
  getEventStats(sinceMs?: number): Record<string, number> {
    const since = sinceMs ? Date.now() - sinceMs : 0;
    const stats: Record<string, number> = {};

    for (const event of this.eventLog) {
      if (event.timestamp >= since) {
        stats[event.type] = (stats[event.type] ?? 0) + 1;
      }
    }

    return stats;
  }

  /**
   * Wait for a specific event (useful for coordinating organs).
   */
  waitFor<T = unknown>(type: OrganEventType, timeoutMs = 30_000): Promise<OrganEvent<T>> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.emitter.off(type, handler);
        reject(new Error(`Timeout waiting for event: ${type}`));
      }, timeoutMs);

      const handler = (event: OrganEvent<T>) => {
        clearTimeout(timer);
        this.emitter.off(type, handler);
        resolve(event);
      };

      this.emitter.on(type, handler);
    });
  }

  /**
   * Shutdown — clean up all listeners.
   */
  shutdown(): void {
    this.emitter.removeAllListeners();
    this.subscriptions.clear();
    this.interceptors = [];
  }
}

// ── Singleton ────────────────────────────────────────

let _nervousSystem: NervousSystem | null = null;

export function getNervousSystem(): NervousSystem {
  if (!_nervousSystem) {
    _nervousSystem = new NervousSystem();
  }
  return _nervousSystem;
}
