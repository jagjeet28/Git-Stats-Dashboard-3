// handles GET (list my repos) and POST (create a repo) for the logged-in user
import { tokenFrom } from "../../_lib/session.js";
export default async function handler(req, res) {
  const token = tokenFrom(req);
  if (!token) return res.status(401).json({ message: "Not logged in" });
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ message: "Not allowed" });
  const url = new URL(req.url, "http://localhost");
  const qs = req.method === "GET" ? url.search : "";
  try {
    const r = await fetch(`https://api.github.com/user/repos${qs}`, {
      method: req.method,
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "git-stats-dashboard", "Content-Type": "application/json" },
      body: req.method === "POST" ? JSON.stringify(req.body || {}) : undefined,
    });
    res.setHeader("Cache-Control", "no-store");
    res.status(r.status).json(await r.json());
  } catch {
    res.status(502).json({ message: "GitHub is unreachable" });
  }
}
