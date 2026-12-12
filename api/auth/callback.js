// step 2: GitHub sends the user back here with ?code=...; we swap it for a token and store it encrypted
import { getCookie, seal, cookie } from "../_lib/session.js";
export default async function handler(req, res) {
  const { code, state } = req.query;
  if (!code || !state || state !== getCookie(req, "gs_state")) return res.status(400).send("Login failed (invalid state). Go back and try again.");
  try {
    const r = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: process.env.GITHUB_CLIENT_ID, client_secret: process.env.GITHUB_CLIENT_SECRET, code }),
    });
    const data = await r.json();
    if (!data.access_token) return res.status(400).send("GitHub did not return a token: " + (data.error_description || data.error || "unknown error"));
    res.setHeader("Set-Cookie", [cookie("gs_session", seal(data.access_token), 60 * 60 * 8), cookie("gs_state", "", 0)]);
    res.redirect(302, "/my-repos");
  } catch {
    res.status(502).send("Could not reach GitHub.");
  }
}
