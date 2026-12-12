import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, Link, NavLink, Navigate, Outlet, useNavigate, useParams, useOutletContext, useLocation } from "react-router-dom";
import html2canvas from "html2canvas";
import { GhProvider } from "./gh";
import { ToastProvider, AuthProvider, ThemeProvider, useToast, useAuth, useTheme } from "./context";
import { useStore } from "./store";
import { useDebounce, useProfile } from "./hooks";
import { searchUsers, session, setToken, refreshRate } from "./api";
import { Modal, Dropdown, ProfileCard, Heatmap, ErrorBoundary, Skeleton, RepoRow, ScoreCard, USER_RE } from "./components";

// code splitting: these load only when needed (React.lazy + Suspense)
const Login = lazy(() => import("./pages/Login"));
const MyRepos = lazy(() => import("./pages/MyRepos"));
const Bookmarks = lazy(() => import("./pages/Bookmarks"));
const CompareForm = lazy(() => import("./pages/Compare").then((m) => ({ default: m.CompareForm })));
const Compare = lazy(() => import("./pages/Compare").then((m) => ({ default: m.Compare })));
const LangChart = lazy(() => import("./Charts").then((m) => ({ default: m.LangChart })));
const ActivityChart = lazy(() => import("./Charts").then((m) => ({ default: m.ActivityChart })));

/* ---------- layout (multi-page SPA shell) ---------- */
function Layout() {
  const rate = useStore((s) => s.rate);
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  useEffect(() => {
    refreshRate();
    const t = setInterval(refreshRate, 30000);
    window.addEventListener("focus", refreshRate); // refresh when you come back to the tab
    return () => { clearInterval(t); window.removeEventListener("focus", refreshRate); };
  }, []);
  const cls = rate ? (rate.remaining / rate.limit <= 0.15 ? "crit" : rate.remaining / rate.limit <= 0.4 ? "warn" : "") : "";
  return (
    <div className="app">
      <header className="terminal-bar">
        <div className="dots"><span className="dot red" /><span className="dot yellow" /><span className="dot grn" /></div>
        <div className="terminal-title">git-stats — developer analytics dashboard</div>
        <div className={`rate-badge ${cls}`}>{rate ? `rate ${rate.remaining}/${rate.limit}` : "rate --/--"}</div>
      </header>
      <nav className="nav">
        <NavLink to="/" end>home</NavLink>
        <NavLink to="/compare">compare</NavLink>
        <NavLink to="/my-repos">my repos</NavLink>
        <NavLink to="/bookmarks">bookmarks</NavLink>
        <span className="sp" />
        <button className="theme-btn" onClick={toggle} aria-label="toggle theme" title="toggle theme">{theme === "dark" ? "☀ light" : "☾ dark"}</button>
        {user ? <a href="#logout" onClick={(e) => { e.preventDefault(); logout(); }}>logout ({user})</a> : <NavLink to="/login">login</NavLink>}
      </nav>
      <ErrorBoundary><Suspense fallback={<Skeleton />}><Outlet /></Suspense></ErrorBoundary>
      <footer className="foot"><span>data via api.github.com</span></footer>
    </div>
  );
}

/* ---------- home: validated search + debounced autocomplete ---------- */
function Home() {
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [sugg, setSugg] = useState([]);
  const ref = useRef(null);
  const nav = useNavigate();
  const recent = useStore((s) => s.recent);
  const debounced = useDebounce(q, 400);
  useEffect(() => ref.current?.focus(), []);
  useEffect(() => {
    if (debounced.length < 3 || !USER_RE.test(debounced)) return setSugg([]);
    searchUsers(debounced).then((r) => setSugg(r.map((u) => u.login))).catch(() => setSugg([]));
  }, [debounced]);
  const submit = (e) => {
    e.preventDefault();
    if (!USER_RE.test(q.trim())) return setErr("Enter a valid GitHub username (letters, numbers, single hyphens).");
    nav(`/user/${q.trim()}`);
  };
  return (
    <section className="hero">
      <p className="eyebrow">// pass a username, get the whole graph</p>
      <h1>git-stats<span className="cursor">_</span></h1>
      <p className="sub">Repos, languages, activity and contribution history for any public GitHub account.</p>
      <form className="cmd-line suggest" onSubmit={submit} autoComplete="off">
        <span className="prompt">$</span>
        <input id="username-input" ref={ref} value={q} onChange={(e) => { setQ(e.target.value); setErr(""); }} placeholder="enter your github username" spellCheck="false" />
        <button id="run-btn" type="submit">run</button>
        {sugg.length > 0 && <ul>{sugg.map((s) => <li key={s} onClick={() => nav(`/user/${s}`)}>{s}</li>)}</ul>}
      </form>
      {err && <p className="ferr" style={{ marginTop: 8 }}>{err}</p>}
      {recent.length > 0 && <div className="chips"><span>recent:</span>{recent.map((r) => <button key={r} className="chip" onClick={() => nav(`/user/${r}`)}>{r}</button>)}</div>}
      <div className="options-row">
        <details className="token-details">
          <summary>optional access token</summary>
          <div className="token-body">
            <input id="token-input" type="password" placeholder="ghp_… (raises rate limit)" defaultValue={session.token} onChange={(e) => { setToken(e.target.value); refreshRate(); }} />
            <p className="hint">Saved in this browser so it applies automatically every time. Sent only to api.github.com.</p>
          </div>
        </details>
      </div>
    </section>
  );
}

/* ---------- user page: dynamic route + nested tabs; state lifted via Outlet context ---------- */
function Status({ p }) {
  if (p.loading) return <Skeleton />;
  if (p.error) return (
    <div className="status-line err">✕ {p.error.message} <button className="btn ghost" onClick={p.reload}>retry</button></div>
  );
  return null;
}

function UserLayout() {
  const { username } = useParams();
  const p = useProfile(username);
  const toast = useToast();
  const add = useStore((s) => s.addBookmark);
  const reportRef = useRef(null);
  const addRecent = useStore((s) => s.addRecent);
  useEffect(() => { if (p.user) addRecent(p.user.login); }, [p.user]);
  useEffect(() => { if (p.error) toast(p.error.message, "error"); }, [p.error]);
  const exportPng = async () => {
    const c = await html2canvas(reportRef.current, { backgroundColor: "#0a0e14", scale: 2 });
    const a = document.createElement("a"); a.download = `${username}-report.png`; a.href = c.toDataURL(); a.click();
  };
  if (p.loading || p.error) return <Status p={p} />;
  return (
    <div className="results" ref={reportRef}>
      <div className="profiles-grid single"><ProfileCard user={p.user} /></div>
      <div className="page-pad" style={{ paddingTop: 0, display: "flex", gap: 8 }}>
        <button className="btn" onClick={() => { add({ login: p.user.login, avatar: p.user.avatar_url }); toast(`Bookmarked ${p.user.login}`); }}>★ bookmark</button>
        <button className="btn ghost" onClick={exportPng}>export PNG</button>
        <button className="btn ghost" onClick={() => { navigator.clipboard?.writeText(window.location.href); toast("Profile link copied"); }}>share link</button>
        {p.cached && <span className="cache-indicator" style={{ alignSelf: "center" }}>⟳ served from cache</span>}
      </div>
      <div className="tabs">
        <NavLink to="" end>overview</NavLink>
        <NavLink to="repos">repositories</NavLink>
      </div>
      <Outlet context={p} />
    </div>
  );
}

function Overview() {
  const p = useOutletContext();
  return (
    <Suspense fallback={<Skeleton />}>
      <div className="panel"><ScoreCard user={p.user} repos={p.repos} events={p.events} /></div>
      <div className="charts-grid">
        <div className="panel"><div className="panel-header"><h2><span className="idx">02</span> language distribution</h2></div><LangChart totals={p.langs} /></div>
        <div className="panel"><div className="panel-header"><h2><span className="idx">03</span> activity, last 14 days</h2></div><ActivityChart events={p.events} /></div>
      </div>
      <div className="panel"><Heatmap events={p.events} /></div>
    </Suspense>
  );
}

/* ---------- repos: search + filter + sort + pagination + modal ---------- */
const PAGE = 8;
function Repos() {
  const { repos } = useOutletContext();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("stars");
  const [lang, setLang] = useState("all");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState(null);
  const q = useDebounce(search, 300);
  const langs = useMemo(() => [...new Set(repos.map((r) => r.language).filter(Boolean))].sort(), [repos]);
  const list = useMemo(() => {
    const f = repos.filter((r) => (lang === "all" || r.language === lang) && r.name.toLowerCase().includes(q.toLowerCase()));
    const s = { stars: (a, b) => b.stargazers_count - a.stargazers_count, forks: (a, b) => b.forks_count - a.forks_count, updated: (a, b) => new Date(b.updated_at) - new Date(a.updated_at), name: (a, b) => a.name.localeCompare(b.name) }[sort];
    return f.sort(s);
  }, [repos, q, sort, lang]);
  useEffect(() => setPage(1), [q, sort, lang]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  return (
    <div className="panel">
      <div className="panel-header">
        <h2><span className="idx">01</span> repositories ({list.length})</h2>
        <div className="controls">
          <input className="second-input" placeholder="search repos…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Dropdown value={sort} onChange={setSort} options={[["stars", "sort: stars"], ["forks", "sort: forks"], ["updated", "sort: updated"], ["name", "sort: name"]]} />
          <Dropdown value={lang} onChange={setLang} options={[["all", "language: all"], ...langs.map((l) => [l, `language: ${l}`])]} />
        </div>
      </div>
      <div className="repo-list">
        {list.length === 0 && <p className="empty-note">No repositories match.</p>}
        {list.slice((page - 1) * PAGE, page * PAGE).map((r) => <RepoRow key={r.id} r={r} onSelect={setSel} />)}
      </div>
      <div className="pager">
        <button className="btn ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>prev</button>
        <span>{page} / {pages}</span>
        <button className="btn ghost" disabled={page === pages} onClick={() => setPage(page + 1)}>next</button>
      </div>
      <Modal open={!!sel} onClose={() => setSel(null)}>
        {sel && (<>
          <h3>{sel.full_name}</h3>
          <p className="bio">{sel.description || "No description."}</p>
          <p className="rstat">★ {sel.stargazers_count} · ⑂ {sel.forks_count} · issues {sel.open_issues_count} · updated {new Date(sel.updated_at).toLocaleDateString()}</p>
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <a className="btn" href={sel.html_url} target="_blank" rel="noreferrer">open on GitHub</a>
            <button className="btn ghost" onClick={() => setSel(null)}>close</button>
          </div>
        </>)}
      </Modal>
    </div>
  );
}

function RequireAuth({ children }) {
  const { user } = useAuth(); const loc = useLocation();
  return user ? children : <Navigate to="/login" state={{ from: loc.pathname }} replace />;
}

const NotFound = () => <div className="form-box"><h3 style={{ color: "#eef2f6" }}>404</h3><p className="bio">Page not found.</p><Link className="btn" to="/">go home</Link></div>;

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider><GhProvider><AuthProvider><ToastProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="user/:username" element={<UserLayout />}>
              <Route index element={<Overview />} />
              <Route path="repos" element={<Repos />} />
            </Route>
            <Route path="compare" element={<CompareForm />} />
            <Route path="compare/:a/:b" element={<Compare />} />
            <Route path="my-repos" element={<MyRepos />} />
            <Route path="login" element={<Login />} />
            <Route path="bookmarks" element={<RequireAuth><Bookmarks /></RequireAuth>} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </ToastProvider></AuthProvider></GhProvider></ThemeProvider>
    </BrowserRouter>
  );
}
