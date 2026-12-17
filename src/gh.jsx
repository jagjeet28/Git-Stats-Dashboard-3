// "Login with GitHub" + create repositories.
// On Vercel (VITE_USE_PROXY=true): real OAuth, token lives in an encrypted httpOnly cookie, calls go through /api/me.
// Locally: paste a personal access token (kept only in this tab's sessionStorage), calls go straight to GitHub.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";

export const oauthMode = import.meta.env.PROD || import.meta.env.VITE_USE_PROXY === "true";
export const ghApi = axios.create({ baseURL: oauthMode ? "/api/me" : "https://api.github.com" });
ghApi.interceptors.request.use((c) => {
  const t = sessionStorage.getItem("gs-pat");
  if (!oauthMode && t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

export const REPO_NAME_RE = /^(?!\.{1,2}$)[A-Za-z0-9._-]{1,100}$/;
export const validRepoName = (n) => REPO_NAME_RE.test(n);

export const errMsg = (e) => {
  const d = e.response?.data;
  const s = e.response?.status;
  if (s === 401) return "Not logged in, or the token is invalid.";
  if (s === 403) return "GitHub refused this. The token needs the 'repo' permission.";
  if (s === 422) return d?.errors?.[0]?.message === "name already exists on this account" ? "You already have a repository with this name." : d?.errors?.[0]?.message || d?.message || "GitHub rejected these details.";
  return d?.message || "Could not reach GitHub. Try again.";
};

export const listMyRepos = () => ghApi.get("/user/repos", { params: { per_page: 100, sort: "updated", affiliation: "owner" } }).then((r) => r.data);
export const createRepo = ({ name, description, isPrivate, readme }) =>
  ghApi.post("/user/repos", { name, description, private: isPrivate, auto_init: readme }).then((r) => r.data);

const GhCtx = createContext();
export const useGh = () => useContext(GhCtx);
export function GhProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!oauthMode && !sessionStorage.getItem("gs-pat")) { setUser(null); setLoading(false); return; }
    try { setUser((await ghApi.get("/user")).data); } catch { setUser(null); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  const loginWithToken = async (t) => {
    sessionStorage.setItem("gs-pat", t.trim());
    try { setUser((await ghApi.get("/user")).data); }
    catch (e) { sessionStorage.removeItem("gs-pat"); throw new Error(errMsg(e)); }
  };
  const logout = () => {
    sessionStorage.removeItem("gs-pat");
    setUser(null);
    if (oauthMode) window.location.href = "/api/auth/logout";
  };
  return <GhCtx.Provider value={{ user, loading, loginWithToken, logout }}>{children}</GhCtx.Provider>;
}
