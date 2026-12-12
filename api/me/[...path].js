// acts as the logged-in user: reads the token from the encrypted cookie. Allows only: GET user, GET user/repos, POST user/repos
import { tokenFrom } from "../_lib/session.js";
export default async function handler(req, res) {
  const token = tokenFrom(req);
  if (!token) return res.status(401).json({ message: "Not logged in" });
  const url = new URL(req.url, "http://localhost");
  const p = decodeURIComponent(url.pathname.replace(/^\/api\/me\/?/, ""));
  url.searchParams.delete("path");
  const ok = (req.method === "GET" && (p === "user" || p === "user/repos")) || (req.method === "POST" && p === "user/repos");
  if (!ok) return res.status(403).json({ message: "Not allowed" });
  const qs = url.searchParams.toString();
  try {
    const r = await fetch(`https://api.github.com/${p}${qs ? "?" + qs : ""}`, {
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
