// step 1: send the user to GitHub's "Authorize" page
import crypto from "node:crypto";
import { cookie } from "../_lib/session.js";
export default function handler(req, res) {
  const state = crypto.randomBytes(16).toString("hex");
  res.setHeader("Set-Cookie", cookie("gs_state", state, 600));
  const q = new URLSearchParams({ client_id: process.env.GITHUB_CLIENT_ID || "", scope: "repo", state });
  res.redirect(302, `https://github.com/login/oauth/authorize?${q}`);
}
