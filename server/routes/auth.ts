import { Router } from "express";
import bcryptjs from "bcryptjs";
import { readJson, writeJson } from "../lib/storage";
import { createSession, destroySession, isValidSession } from "../middleware/auth";

interface Settings {
  adminUsername: string;
  adminPasswordHash: string;
}

function isSetupComplete(): boolean {
  try {
    const s = readJson<Settings>("settings.json");
    return !!(s.adminUsername && s.adminPasswordHash);
  } catch {
    return false;
  }
}

const router = Router();

// Returns whether first-run setup is still needed
router.get("/needs-setup", (_req, res) => {
  res.json({ needsSetup: !isSetupComplete() });
});

// One-time setup endpoint — only works when no admin is configured
router.post("/setup", async (req, res) => {
  try {
    if (isSetupComplete()) {
      res.status(403).json({ error: "Admin already configured" });
      return;
    }
    const { username, password } = req.body as { username: string; password: string };
    if (!username || username.length < 3) {
      res.status(400).json({ error: "Username must be at least 3 characters" });
      return;
    }
    if (!password || password.length < 8) {
      res.status(400).json({ error: "Password must be at least 8 characters" });
      return;
    }
    const hash = await bcryptjs.hash(password, 12);
    const settings = readJson<Settings & Record<string, unknown>>("settings.json");
    settings.adminUsername = username;
    settings.adminPasswordHash = hash;
    writeJson("settings.json", settings);

    const token = createSession();
    res.json({ token, username });
  } catch {
    res.status(500).json({ error: "Setup failed" });
  }
});

router.post("/login", async (req, res) => {
  try {
    if (!isSetupComplete()) {
      res.status(403).json({ error: "Admin not configured. Please complete setup first." });
      return;
    }
    const { username, password } = req.body as { username: string; password: string };
    if (!username || !password) {
      res.status(400).json({ error: "Username and password required" });
      return;
    }
    const settings = readJson<Settings>("settings.json");
    if (username !== settings.adminUsername) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const valid = await bcryptjs.compare(password, settings.adminPasswordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = createSession();
    res.json({ token, username });
  } catch {
    res.status(500).json({ error: "Login failed" });
  }
});

router.post("/logout", (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    destroySession(authHeader.slice(7));
  }
  res.json({ ok: true });
});

router.get("/me", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ authenticated: false });
    return;
  }
  const token = authHeader.slice(7);
  if (isValidSession(token)) {
    res.json({ authenticated: true });
  } else {
    res.status(401).json({ authenticated: false });
  }
});

export default router;
