// Vercel serverless function: keeps GITHUB_TOKEN on the server and caches responses at the edge
export default async function handler(req, res) {
  const { path = [], ...rest } = req.query;
  const p = Array.isArray(path) ? path.join("/") : path;
  if (req.method !== "GET" || !/^(users|repos|search\/users|rate_limit)/.test(p)) return res.status(403).json({ message: "Not allowed" });
  const qs = new URLSearchParams(rest).toString();
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "git-stats-dashboard" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const r = await fetch(`https://api.github.com/${p}${qs ? "?" + qs : ""}`, { headers });
    ["x-ratelimit-remaining", "x-ratelimit-limit", "x-ratelimit-reset"].forEach((h) => { const v = r.headers.get(h); if (v) res.setHeader(h, v); });
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    res.status(r.status).json(await r.json());
  } catch {
    res.status(502).json({ message: "GitHub is unreachable" });
  }
}
