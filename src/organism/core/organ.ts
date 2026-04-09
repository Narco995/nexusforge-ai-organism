/**
 * ═══════════════════════════════════════════════════════════
 *  NEXUSFORGE ORGANISM — Organ Base Class
 * ═══════════════════════════════════════════════════════════
 * 
 * Inspired by ROS 2 Lifecycle Nodes (managed nodes) and 
 * industrial PLC state machines (IEC 61131-3).
 * 
 * Every organ in the organism follows a deterministic lifecycle:
 *   Unconfigured → Inactive → Active → Finalized
 * 
 * Each transition is a callback the organ implements.
 * The organism (supervisor) controls transitions, not the organ itself.
 * This gives us: deterministic startup, graceful shutdown, health monitoring.
 */

import { getNervousSystem, type NervousSystem, type OrganEvent, type OrganEventType } from "../nervous-system/event-bus";

// ── Lifecycle States ─────────────────────────────────

export type OrganState =
  | "unconfigured"   // Just created, no resources allocated
  | "inactive"       // Configured but not running
  | "active"         // Running, doing its job
  | "finalized"      // Shut down, resources released
  | "error";         // Something went wrong

export type LifecycleTransition =
  | "configure"      // unconfigured → inactive
  | "activate"       // inactive → active
  | "deactivate"     // active → inactive
  | "cleanup"        // inactive → unconfigured
  | "shutdown"       // any → finalized
  | "error";         // any → error

// Valid transitions map (state machine)
const VALID_TRANSITIONS: Record<OrganState, Partial<Record<LifecycleTransition, OrganState>>> = {
  unconfigured: { configure: "inactive", shutdown: "finalized", error: "error" },
  inactive:     { activate: "active", cleanup: "unconfigured", shutdown: "finalized", error: "error" },
  active:       { deactivate: "inactive", shutdown: "finalized", error: "error" },
  finalized:    {},  // Terminal state
  error:        { cleanup: "unconfigured", shutdown: "finalized" },
};

// ── Organ Interface ──────────────────────────────────

export interface OrganConfig {
  name: string;
  version: string;
  description: string;
  dependencies?: string[];  // Other organs this one depends on
  heartbeatIntervalMs?: number;
}

export interface OrganHealth {
  state: OrganState;
  lastHeartbeat: number;
  errors: string[];
  metrics: Record<string, number>;
  uptime: number;
}

// ── Organ Base Class ─────────────────────────────────

export abstract class Organ {
  readonly config: OrganConfig;
  protected state: OrganState = "unconfigured";
  protected nervousSystem: NervousSystem;
  private organEmitter: ReturnType<NervousSystem["registerOrgan"]>;
  private errors: string[] = [];
  private metrics: Record<string, number> = {};
  private startTime: number = 0;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private unsubscribers: Array<() => void> = [];

  constructor(config: OrganConfig) {
    this.config = config;
    this.nervousSystem = getNervousSystem();
    this.organEmitter = this.nervousSystem.registerOrgan(config.name);
  }

  // ── Lifecycle Callbacks (organs implement these) ──

  /** Allocate resources, validate config. Return error string or null. */
  protected abstract onConfigure(): Promise<string | null>;

  /** Start doing work. Return error string or null. */
  protected abstract onActivate(): Promise<string | null>;

  /** Pause work, keep resources. Return error string or null. */
  protected abstract onDeactivate(): Promise<string | null>;

  /** Release all resources. Return error string or null. */
  protected abstract onCleanup(): Promise<string | null>;

  // ── Lifecycle Transitions (supervisor calls these) ──

  async transition(action: LifecycleTransition): Promise<boolean> {
    const nextState = VALID_TRANSITIONS[this.state]?.[action];

    if (!nextState) {
      const msg = `[${this.config.name}] Invalid transition: ${action} from state ${this.state}`;
      this.errors.push(msg);
      this.emit("health:warning", { message: msg });
      return false;
    }

    const prevState = this.state;
    let error: string | null = null;

    try {
      switch (action) {
        case "configure":
          error = await this.onConfigure();
          break;
        case "activate":
          error = await this.onActivate();
          this.startTime = Date.now();
          this.startHeartbeat();
          break;
        case "deactivate":
          this.stopHeartbeat();
          error = await this.onDeactivate();
          break;
        case "cleanup":
          this.stopHeartbeat();
          error = await this.onCleanup();
          break;
        case "shutdown":
          this.stopHeartbeat();
          if (this.state === "active") {
            await this.onDeactivate().catch(() => {});
          }
          if (this.state !== "unconfigured") {
            await this.onCleanup().catch(() => {});
          }
          break;
      }
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }

    if (error) {
      this.state = "error";
      this.errors.push(error);
      this.emit("health:critical", { organ: this.config.name, error, transition: action });
      return false;
    }

    this.state = nextState;
    this.emit("organism:evolve", {
      organ: this.config.name,
      from: prevState,
      to: this.state,
      transition: action,
    });

    return true;
  }

  // ── Public API ──

  getState(): OrganState {
    return this.state;
  }

  getHealth(): OrganHealth {
    return {
      state: this.state,
      lastHeartbeat: this.metrics._lastHeartbeat ?? 0,
      errors: [...this.errors],
      metrics: { ...this.metrics },
      uptime: this.startTime > 0 ? Date.now() - this.startTime : 0,
    };
  }

  // ── Helpers for subclasses ──

  protected emit<T>(type: OrganEventType, payload: T, priority: OrganEvent["priority"] = "normal") {
    this.organEmitter.emit(type, payload, priority);
  }

  protected subscribe<T>(type: OrganEventType | "*", handler: (event: OrganEvent<T>) => void | Promise<void>) {
    const unsub = this.organEmitter.on(type, handler);
    this.unsubscribers.push(unsub);
    return unsub;
  }

  protected setMetric(key: string, value: number) {
    this.metrics[key] = value;
  }

  protected incrementMetric(key: string, by = 1) {
    this.metrics[key] = (this.metrics[key] ?? 0) + by;
  }

  // ── Heartbeat ──

  private startHeartbeat() {
    const interval = this.config.heartbeatIntervalMs ?? 30_000;
    this.heartbeatTimer = setInterval(() => {
      this.metrics._lastHeartbeat = Date.now();
      this.emit("organism:heartbeat", {
        organ: this.config.name,
        state: this.state,
        uptime: Date.now() - this.startTime,
      });
    }, interval);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  /** Full teardown — call when shutting down the organism. */
  async destroy() {
    await this.transition("shutdown");
    for (const unsub of this.unsubscribers) unsub();
    this.unsubscribers = [];
  }
}
