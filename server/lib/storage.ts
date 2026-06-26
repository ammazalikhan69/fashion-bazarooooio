import fs from "node:fs";
import path from "node:path";

// On Vercel: process.cwd() = /var/task (project root in the function runtime)
// In local dev: process.cwd() = project root
// This is more reliable than import.meta.url inside a bundled serverless function.

export const DATA_DIR = path.join(process.cwd(), "server", "data");

// Vercel filesystem is read-only except /tmp; use /tmp/uploads there
export const UPLOADS_DIR = process.env.VERCEL
  ? "/tmp/uploads"
  : path.join(process.cwd(), "uploads");

// In-memory store seeded from JSON files
// On Vercel: reads work (files bundled via includeFiles), writes are in-memory only
// In local dev: reads + writes persist to disk
const memoryStore = new Map<string, unknown>();

function seed(filename: string): void {
  if (memoryStore.has(filename)) return;
  try {
    const filepath = path.join(DATA_DIR, filename);
    if (fs.existsSync(filepath)) {
      const raw = fs.readFileSync(filepath, "utf-8");
      memoryStore.set(filename, JSON.parse(raw));
      return;
    }
  } catch { /* fall through to empty default */ }
  // Default empty value
  const isEmpty = ["products", "categories", "reviews"].some(k => filename.includes(k));
  memoryStore.set(filename, isEmpty ? [] : {});
}

export function readJson<T>(filename: string): T {
  seed(filename);
  return memoryStore.get(filename) as T;
}

export function writeJson<T>(filename: string, data: T): void {
  memoryStore.set(filename, data);
  try {
    const filepath = path.join(DATA_DIR, filename);
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(filepath, JSON.stringify(data, null, 2), "utf-8");
  } catch {
    // Silently ignore on Vercel's read-only filesystem
  }
}

export function ensureDirs(): void {
  const dirs = [
    UPLOADS_DIR,
    path.join(UPLOADS_DIR, "products"),
    path.join(UPLOADS_DIR, "categories"),
    path.join(UPLOADS_DIR, "banners"),
    path.join(UPLOADS_DIR, "reviews"),
  ];
  for (const dir of dirs) {
    try { fs.mkdirSync(dir, { recursive: true }); } catch { /* ignore */ }
  }
}
