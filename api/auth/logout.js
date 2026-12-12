import { cookie } from "../_lib/session.js";
export default function handler(req, res) {
  res.setHeader("Set-Cookie", cookie("gs_session", "", 0));
  res.redirect(302, "/");
}
