/**
 * ═══════════════════════════════════════════════════════════
 *  NEXUSFORGE ORGANISM — File Watcher (Sensory Organ)
 * ═══════════════════════════════════════════════════════════
 * 
 * The eyes and ears of the organism. Watches the filesystem,
 * detects changes, and broadcasts nerve impulses.
 * 
 * Debounces rapid changes (like auto-saves).
 * Ignores noise (node_modules, .git, build outputs).
 */

import { watch, type FSWatcher } from "fs";
import { readdir, stat } from "fs/promises";
import { join, relative, extname } from "path";
import { Organ } from "../core/organ";

const IGNORE_DIRS = new Set([
  "node_modules", ".git", ".next", "dist", "build",
  "__pycache__", ".venv", "vendor", "target", ".turbo",
]);

const WATCH_EXTENSIONS = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".json", ".css", ".scss",
  ".html", ".md", ".yaml", ".yml", ".toml", ".env",
  ".prisma", ".sql", ".graphql",
]);

export class FileWatcher extends Organ {
  private watchers: Map<string, FSWatcher> = new Map();
  private projectRoot: string = "";
  private debounceMap: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private debounceMs = 300;

  constructor() {
    super({
      name: "file-watcher",
      version: "1.0.0",
      description: "Sensory organ that monitors filesystem changes",
      heartbeatIntervalMs: 60_000,
    });
  }

  protected async onConfigure(): Promise<string | null> {
    return null;
  }

  protected async onActivate(): Promise<string | null> {
    return null;
  }

  protected async onDeactivate(): Promise<string | null> {
    this.stopWatching();
    return null;
  }

  protected async onCleanup(): Promise<string | null> {
    this.stopWatching();
    return null;
  }

  // ── Watch a Project ────────────────────────────────

  async watchProject(rootPath: string): Promise<void> {
    this.projectRoot = rootPath;
    this.stopWatching(); // Clear existing watchers

    await this.watchDirectory(rootPath);
    this.setMetric("watchedDirs", this.watchers.size);

    this.emit("organism:heartbeat", {
      organ: this.config.name,
      message: `Watching ${this.watchers.size} directories`,
    });
  }

  private async watchDirectory(dirPath: string) {
    try {
      const entries = await readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.isDirectory() && !IGNORE_DIRS.has(entry.name)) {
          const fullPath = join(dirPath, entry.name);
          await this.watchDirectory(fullPath);
        }
      }

      // Watch this directory
      const watcher = watch(dirPath, (eventType, filename) => {
        if (!filename) return;
        const fullPath = join(dirPath, filename);
        const relPath = relative(this.projectRoot, fullPath);

        // Check if we should track this file
        const ext = extname(filename);
        const isDir = !ext;
        const isIgnored = filename.split("/").some(p => IGNORE_DIRS.has(p));

        if (isIgnored) return;
        if (!isDir && !WATCH_EXTENSIONS.has(ext)) return;

        // Debounce rapid changes
        const existing = this.debounceMap.get(fullPath);
        if (existing) clearTimeout(existing);

        this.debounceMap.set(fullPath, setTimeout(async () => {
          this.debounceMap.delete(fullPath);

          try {
            const fileStat = await stat(fullPath).catch(() => null);

            if (!fileStat) {
              // File was deleted
              this.emit("fs:file-deleted", { path: fullPath, relativePath: relPath });
              this.incrementMetric("filesDeleted");
            } else if (fileStat.isFile()) {
              // Check if it's a new file (very recent creation)
              const age = Date.now() - fileStat.birthtimeMs;
              if (age < 5000) {
                this.emit("fs:file-created", { path: fullPath, relativePath: relPath });
                this.incrementMetric("filesCreated");
              } else {
                this.emit("fs:file-modified", { path: fullPath, relativePath: relPath });
                this.incrementMetric("filesModified");
              }
            }
          } catch {
            // Stat failed — file might have been deleted between watch and stat
            this.emit("fs:file-deleted", { path: fullPath, relativePath: relPath });
          }
        }, this.debounceMs));
      });

      this.watchers.set(dirPath, watcher);
    } catch {
      // Directory not accessible
    }
  }

  private stopWatching() {
    for (const [, watcher] of this.watchers) {
      watcher.close();
    }
    this.watchers.clear();

    for (const [, timer] of this.debounceMap) {
      clearTimeout(timer);
    }
    this.debounceMap.clear();
  }

  getWatchedPaths(): string[] {
    return [...this.watchers.keys()];
  }
}
