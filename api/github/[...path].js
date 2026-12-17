// Vercel serverless function: keeps GITHUB_TOKEN on the server and caches responses at the edge
export default async function handler(req, res) {
  // read the path straight from the URL (works the same on every Vercel setup)
  const url = new URL(req.url, "http://localhost");
  const p = decodeURIComponent(url.pathname.replace(/^\/api\/github\/?/, ""));
  url.searchParams.delete("path");
  if (req.method !== "GET" || !/^(users|repos|search\/users|rate_limit)/.test(p)) return res.status(403).json({ message: "Not allowed" });
  const qs = url.searchParams.toString();
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "git-stats-dashboard" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const target = `https://api.github.com/${p}${qs ? "?" + qs : ""}`;
    let r = await fetch(target, { headers });
    if (r.status === 401 && headers.Authorization) { delete headers.Authorization; r = await fetch(target, { headers }); }
    ["x-ratelimit-remaining", "x-ratelimit-limit", "x-ratelimit-reset"].forEach((h) => { const v = r.headers.get(h); if (v) res.setHeader(h, v); });
    // the live limit must never be cached; everything else is cached for 5 minutes
    res.setHeader("Cache-Control", p === "rate_limit" ? "no-store" : "s-maxage=300, stale-while-revalidate=600");
    res.status(r.status).json(await r.json());
  } catch {
    res.status(502).json({ message: "GitHub is unreachable" });
  }
}
