/**
 * ═══════════════════════════════════════════════════════════
 *  NEXUSFORGE ORGANISM — Knowledge Engine (The Brain)
 * ═══════════════════════════════════════════════════════════
 * 
 * The knowledge engine UNDERSTANDS codebases, not just indexes them.
 * 
 * Three layers:
 *   1. Structural — AST parsing, what functions/classes exist
 *   2. Relational — dependency graph, what calls what
 *   3. Semantic   — embeddings for "find me the auth logic" queries
 * 
 * Inspired by:
 *   - Cursor's Merkle tree change detection
 *   - Sourcegraph's code intelligence
 *   - Industrial PLC tag databases (structured data about real-world entities)
 */

import { createHash } from "crypto";
import { readFile, readdir, stat } from "fs/promises";
import { join, relative, extname } from "path";
import { Organ } from "../core/organ";

// ── Types ────────────────────────────────────────────

export interface CodeSymbol {
  name: string;
  kind: "function" | "class" | "interface" | "type" | "variable" | "export" | "import" | "enum";
  file: string;
  line: number;
  endLine: number;
  exported: boolean;
  jsDoc?: string;
  parameters?: string[];
  returnType?: string;
  dependencies: string[];  // Symbols this one references
}

export interface FileIndex {
  path: string;
  hash: string;           // SHA-256 content hash
  symbols: CodeSymbol[];
  imports: string[];      // What this file imports
  exports: string[];      // What this file exports
  lines: number;
  language: string;
  lastIndexed: number;
}

export interface DependencyEdge {
  from: string;  // file path
  to: string;    // file path or package name
  kind: "import" | "call" | "extends" | "implements";
  symbols: string[];  // Which symbols are involved
}

export interface CodebaseKnowledge {
  files: Map<string, FileIndex>;
  dependencyGraph: DependencyEdge[];
  symbolIndex: Map<string, CodeSymbol[]>;  // symbol name → locations
  merkleRoot: string;
  lastFullScan: number;
  totalFiles: number;
  totalSymbols: number;
}

// ── File Extensions to Parse ─────────────────────────

const CODE_EXTENSIONS = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
  ".py", ".rs", ".go", ".java", ".cs", ".rb",
  ".json", ".yaml", ".yml", ".toml",
  ".css", ".scss", ".html", ".vue", ".svelte",
]);

const IGNORE_DIRS = new Set([
  "node_modules", ".git", ".next", "dist", "build",
  "__pycache__", ".venv", "vendor", "target",
]);

// ── Knowledge Engine Organ ───────────────────────────

export class KnowledgeEngine extends Organ {
  private knowledge: CodebaseKnowledge;
  private projectRoot: string = "";

  constructor() {
    super({
      name: "knowledge-engine",
      version: "1.0.0",
      description: "Understands codebases through structural, relational, and semantic analysis",
      heartbeatIntervalMs: 60_000,
    });

    this.knowledge = {
      files: new Map(),
      dependencyGraph: [],
      symbolIndex: new Map(),
      merkleRoot: "",
      lastFullScan: 0,
      totalFiles: 0,
      totalSymbols: 0,
    };
  }

  // ── Lifecycle ──

  protected async onConfigure(): Promise<string | null> {
    return null; // No special config needed
  }

  protected async onActivate(): Promise<string | null> {
    // Listen for file changes to re-index incrementally
    this.subscribe<{ path: string }>("fs:file-modified", async (event) => {
      await this.indexFile(event.payload.path);
    });

    this.subscribe<{ path: string }>("fs:file-created", async (event) => {
      await this.indexFile(event.payload.path);
    });

    this.subscribe<{ path: string }>("fs:file-deleted", (event) => {
      this.removeFile(event.payload.path);
    });

    return null;
  }

  protected async onDeactivate(): Promise<string | null> {
    return null;
  }

  protected async onCleanup(): Promise<string | null> {
    this.knowledge.files.clear();
    this.knowledge.symbolIndex.clear();
    this.knowledge.dependencyGraph = [];
    return null;
  }

  // ── Core: Index a Project ──────────────────────────

  async indexProject(rootPath: string): Promise<void> {
    this.projectRoot = rootPath;
    const filePaths = await this.walkDirectory(rootPath);
    
    // Index all files
    let symbolCount = 0;
    for (const path of filePaths) {
      const fileIndex = await this.indexFile(path);
      if (fileIndex) symbolCount += fileIndex.symbols.length;
    }

    // Build dependency graph
    this.buildDependencyGraph();

    // Compute Merkle root
    this.knowledge.merkleRoot = this.computeMerkleRoot();
    this.knowledge.lastFullScan = Date.now();
    this.knowledge.totalFiles = this.knowledge.files.size;
    this.knowledge.totalSymbols = symbolCount;

    this.setMetric("filesIndexed", this.knowledge.totalFiles);
    this.setMetric("symbolsFound", this.knowledge.totalSymbols);
    this.setMetric("dependencyEdges", this.knowledge.dependencyGraph.length);

    this.emit("knowledge:indexed", {
      files: this.knowledge.totalFiles,
      symbols: this.knowledge.totalSymbols,
      merkleRoot: this.knowledge.merkleRoot,
    });
  }

  // ── Index a Single File ────────────────────────────

  async indexFile(filePath: string): Promise<FileIndex | null> {
    try {
      const ext = extname(filePath);
      if (!CODE_EXTENSIONS.has(ext)) return null;

      const content = await readFile(filePath, "utf-8");
      const hash = createHash("sha256").update(content).digest("hex");

      // Skip if unchanged
      const existing = this.knowledge.files.get(filePath);
      if (existing?.hash === hash) return existing;

      const relPath = this.projectRoot ? relative(this.projectRoot, filePath) : filePath;
      const lines = content.split("\n").length;
      const language = this.detectLanguage(ext);

      // Extract symbols (smart regex-based parsing — fast, no heavy AST deps)
      const symbols = this.extractSymbols(content, relPath, language);
      const imports = this.extractImports(content, language);
      const exports = this.extractExports(content, language);

      const fileIndex: FileIndex = {
        path: relPath,
        hash,
        symbols,
        imports,
        exports,
        lines,
        language,
        lastIndexed: Date.now(),
      };

      this.knowledge.files.set(filePath, fileIndex);

      // Update symbol index
      for (const symbol of symbols) {
        const existing = this.knowledge.symbolIndex.get(symbol.name) ?? [];
        // Remove old entry for this file
        const filtered = existing.filter(s => s.file !== relPath);
        filtered.push(symbol);
        this.knowledge.symbolIndex.set(symbol.name, filtered);
      }

      this.emit("knowledge:updated", { file: relPath, symbols: symbols.length });
      return fileIndex;
    } catch {
      return null;
    }
  }

  private removeFile(filePath: string) {
    const fileIndex = this.knowledge.files.get(filePath);
    if (!fileIndex) return;

    // Remove from symbol index
    for (const symbol of fileIndex.symbols) {
      const entries = this.knowledge.symbolIndex.get(symbol.name);
      if (entries) {
        const filtered = entries.filter(s => s.file !== fileIndex.path);
        if (filtered.length === 0) {
          this.knowledge.symbolIndex.delete(symbol.name);
        } else {
          this.knowledge.symbolIndex.set(symbol.name, filtered);
        }
      }
    }

    this.knowledge.files.delete(filePath);
    this.knowledge.dependencyGraph = this.knowledge.dependencyGraph.filter(
      e => e.from !== fileIndex.path && e.to !== fileIndex.path
    );
  }

  // ── Smart Symbol Extraction (Regex-based, fast) ───

  private extractSymbols(content: string, filePath: string, language: string): CodeSymbol[] {
    const symbols: CodeSymbol[] = [];

    if (language === "typescript" || language === "javascript") {
      // Function declarations
      const funcRegex = /^(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)(?:\s*:\s*([^\n{]+))?/gm;
      let match;
      while ((match = funcRegex.exec(content)) !== null) {
        const line = content.substring(0, match.index).split("\n").length;
        symbols.push({
          name: match[1]!,
          kind: "function",
          file: filePath,
          line,
          endLine: line,
          exported: match[0].includes("export"),
          parameters: match[2] ? match[2].split(",").map(p => p.trim()).filter(Boolean) : [],
          returnType: match[3]?.trim(),
          dependencies: [],
        });
      }

      // Arrow function exports: export const foo = (...) => ...
      const arrowRegex = /^export\s+(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\(([^)]*)\)(?:\s*:\s*([^\n=]+))?\s*=>/gm;
      while ((match = arrowRegex.exec(content)) !== null) {
        const line = content.substring(0, match.index).split("\n").length;
        symbols.push({
          name: match[1]!,
          kind: "function",
          file: filePath,
          line,
          endLine: line,
          exported: true,
          parameters: match[2] ? match[2].split(",").map(p => p.trim()).filter(Boolean) : [],
          returnType: match[3]?.trim(),
          dependencies: [],
        });
      }

      // Classes
      const classRegex = /^(?:export\s+)?(?:abstract\s+)?class\s+(\w+)(?:\s+extends\s+(\w+))?(?:\s+implements\s+([\w,\s]+))?/gm;
      while ((match = classRegex.exec(content)) !== null) {
        const line = content.substring(0, match.index).split("\n").length;
        symbols.push({
          name: match[1]!,
          kind: "class",
          file: filePath,
          line,
          endLine: line,
          exported: match[0].includes("export"),
          dependencies: [
            ...(match[2] ? [match[2]] : []),
            ...(match[3] ? match[3].split(",").map(s => s.trim()) : []),
          ],
        });
      }

      // Interfaces
      const ifaceRegex = /^(?:export\s+)?interface\s+(\w+)(?:\s+extends\s+([\w,\s]+))?/gm;
      while ((match = ifaceRegex.exec(content)) !== null) {
        const line = content.substring(0, match.index).split("\n").length;
        symbols.push({
          name: match[1]!,
          kind: "interface",
          file: filePath,
          line,
          endLine: line,
          exported: match[0].includes("export"),
          dependencies: match[2] ? match[2].split(",").map(s => s.trim()) : [],
        });
      }

      // Type aliases
      const typeRegex = /^(?:export\s+)?type\s+(\w+)/gm;
      while ((match = typeRegex.exec(content)) !== null) {
        const line = content.substring(0, match.index).split("\n").length;
        symbols.push({
          name: match[1]!,
          kind: "type",
          file: filePath,
          line,
          endLine: line,
          exported: match[0].includes("export"),
          dependencies: [],
        });
      }

      // Enums
      const enumRegex = /^(?:export\s+)?(?:const\s+)?enum\s+(\w+)/gm;
      while ((match = enumRegex.exec(content)) !== null) {
        const line = content.substring(0, match.index).split("\n").length;
        symbols.push({
          name: match[1]!,
          kind: "enum",
          file: filePath,
          line,
          endLine: line,
          exported: match[0].includes("export"),
          dependencies: [],
        });
      }
    }

    return symbols;
  }

  private extractImports(content: string, language: string): string[] {
    const imports: string[] = [];

    if (language === "typescript" || language === "javascript") {
      // import { x, y } from 'module'
      // import x from 'module'
      const importRegex = /import\s+(?:{[^}]*}|[\w*]+)\s+from\s+["']([^"']+)["']/g;
      let match;
      while ((match = importRegex.exec(content)) !== null) {
        imports.push(match[1]!);
      }

      // const x = require('module')
      const requireRegex = /require\s*\(\s*["']([^"']+)["']\s*\)/g;
      while ((match = requireRegex.exec(content)) !== null) {
        imports.push(match[1]!);
      }
    }

    return [...new Set(imports)];
  }

  private extractExports(content: string, language: string): string[] {
    const exports: string[] = [];

    if (language === "typescript" || language === "javascript") {
      // Named exports: export { foo, bar }
      const namedRegex = /export\s+{\s*([^}]+)\s*}/g;
      let match;
      while ((match = namedRegex.exec(content)) !== null) {
        const names = match[1]!.split(",").map(n => {
          const parts = n.trim().split(/\s+as\s+/);
          return parts[parts.length - 1]!.trim();
        });
        exports.push(...names);
      }

      // export default
      if (/export\s+default\s+/.test(content)) {
        exports.push("default");
      }
    }

    return [...new Set(exports)];
  }

  // ── Dependency Graph ───────────────────────────────

  private buildDependencyGraph(): void {
    this.knowledge.dependencyGraph = [];

    for (const [filePath, fileIndex] of this.knowledge.files) {
      for (const importPath of fileIndex.imports) {
        const relPath = fileIndex.path;

        // Check if import resolves to another indexed file
        const resolvedFile = this.resolveImport(filePath, importPath);

        this.knowledge.dependencyGraph.push({
          from: relPath,
          to: resolvedFile ?? importPath,
          kind: "import",
          symbols: [], // Could be enriched with named import tracking
        });
      }
    }
  }

  private resolveImport(fromFile: string, importPath: string): string | null {
    if (!importPath.startsWith(".") && !importPath.startsWith("/")) {
      return null; // External package
    }

    const dir = fromFile.substring(0, fromFile.lastIndexOf("/"));
    const resolved = join(dir, importPath);

    // Try exact match with extensions
    for (const ext of ["", ".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.tsx"]) {
      const candidate = resolved + ext;
      if (this.knowledge.files.has(candidate)) return relative(this.projectRoot, candidate);
    }

    return null;
  }

  // ── Query API (the smart part) ────────────────────

  /** Find a symbol by name — returns all locations */
  findSymbol(name: string): CodeSymbol[] {
    return this.knowledge.symbolIndex.get(name) ?? [];
  }

  /** Find symbols matching a pattern */
  searchSymbols(pattern: string | RegExp): CodeSymbol[] {
    const regex = typeof pattern === "string" ? new RegExp(pattern, "i") : pattern;
    const results: CodeSymbol[] = [];

    for (const [name, symbols] of this.knowledge.symbolIndex) {
      if (regex.test(name)) {
        results.push(...symbols);
      }
    }

    return results;
  }

  /** Find all files that import a given module */
  findImporters(modulePath: string): string[] {
    return this.knowledge.dependencyGraph
      .filter(e => e.to === modulePath)
      .map(e => e.from);
  }

  /** Find all files imported by a given file */
  findImports(filePath: string): string[] {
    return this.knowledge.dependencyGraph
      .filter(e => e.from === filePath)
      .map(e => e.to);
  }

  /** Get the dependency chain from file A to file B */
  findDependencyPath(from: string, to: string, maxDepth = 10): string[] | null {
    const visited = new Set<string>();
    const queue: Array<{ node: string; path: string[] }> = [{ node: from, path: [from] }];

    while (queue.length > 0) {
      const { node, path } = queue.shift()!;
      if (node === to) return path;
      if (path.length > maxDepth) continue;
      if (visited.has(node)) continue;
      visited.add(node);

      for (const dep of this.findImports(node)) {
        queue.push({ node: dep, path: [...path, dep] });
      }
    }

    return null;
  }

  /** Get all symbols in a file */
  getFileSymbols(filePath: string): CodeSymbol[] {
    return this.knowledge.files.get(filePath)?.symbols ?? [];
  }

  /** Get a summary of the codebase */
  getCodebaseSummary(): {
    totalFiles: number;
    totalSymbols: number;
    dependencyEdges: number;
    fileTypes: Record<string, number>;
    largestFiles: Array<{ path: string; lines: number }>;
    mostConnected: Array<{ file: string; connections: number }>;
  } {
    const fileTypes: Record<string, number> = {};
    const fileSizes: Array<{ path: string; lines: number }> = [];
    const connectionCount: Record<string, number> = {};

    for (const [path, file] of this.knowledge.files) {
      fileTypes[file.language] = (fileTypes[file.language] ?? 0) + 1;
      fileSizes.push({ path: file.path, lines: file.lines });
    }

    for (const edge of this.knowledge.dependencyGraph) {
      connectionCount[edge.from] = (connectionCount[edge.from] ?? 0) + 1;
      connectionCount[edge.to] = (connectionCount[edge.to] ?? 0) + 1;
    }

    fileSizes.sort((a, b) => b.lines - a.lines);

    const mostConnected = Object.entries(connectionCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([file, connections]) => ({ file, connections }));

    return {
      totalFiles: this.knowledge.totalFiles,
      totalSymbols: this.knowledge.totalSymbols,
      dependencyEdges: this.knowledge.dependencyGraph.length,
      fileTypes,
      largestFiles: fileSizes.slice(0, 10),
      mostConnected,
    };
  }

  /** Get the full knowledge snapshot (for the agent to reason about) */
  getKnowledgeSnapshot(): CodebaseKnowledge {
    return this.knowledge;
  }

  /** Has the codebase changed since last full scan? */
  hasChanges(): boolean {
    const currentRoot = this.computeMerkleRoot();
    return currentRoot !== this.knowledge.merkleRoot;
  }

  // ── Merkle Tree (simplified) ───────────────────────

  private computeMerkleRoot(): string {
    const hashes = [...this.knowledge.files.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([path, file]) => `${path}:${file.hash}`)
      .join("|");

    return createHash("sha256").update(hashes).digest("hex");
  }

  // ── Utilities ──────────────────────────────────────

  private async walkDirectory(dir: string): Promise<string[]> {
    const files: string[] = [];

    try {
      const entries = await readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = join(dir, entry.name);

        if (entry.isDirectory()) {
          if (!IGNORE_DIRS.has(entry.name)) {
            files.push(...await this.walkDirectory(fullPath));
          }
        } else if (entry.isFile() && CODE_EXTENSIONS.has(extname(entry.name))) {
          files.push(fullPath);
        }
      }
    } catch {
      // Directory not accessible, skip
    }

    return files;
  }

  private detectLanguage(ext: string): string {
    const map: Record<string, string> = {
      ".ts": "typescript", ".tsx": "typescript",
      ".js": "javascript", ".jsx": "javascript", ".mjs": "javascript", ".cjs": "javascript",
      ".py": "python", ".rs": "rust", ".go": "go",
      ".java": "java", ".cs": "csharp", ".rb": "ruby",
      ".json": "json", ".yaml": "yaml", ".yml": "yaml", ".toml": "toml",
      ".css": "css", ".scss": "scss", ".html": "html",
      ".vue": "vue", ".svelte": "svelte",
    };
    return map[ext] ?? "unknown";
  }
}
