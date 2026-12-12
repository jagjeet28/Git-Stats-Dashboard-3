import { useEffect, useState } from "react";
import { useGh, oauthMode, listMyRepos, createRepo, validRepoName, errMsg } from "../gh";
import { useToast } from "../context";
import { Input, Dropdown, RepoRow, Skeleton } from "../components";

function Connect() {
  const { loginWithToken } = useGh();
  const [t, setT] = useState(""); const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (t.trim().length < 20) return setErr("Paste a valid GitHub token.");
    try { await loginWithToken(t); } catch (x) { setErr(x.message); }
  };
  return (
    <div className="form-box">
      <h3 style={{ color: "var(--text-bright)", marginTop: 0 }}>Connect your GitHub account</h3>
      <p className="bio">Log in to see your own repositories and create new ones from this dashboard.</p>
      {oauthMode ? (
        <a className="btn" href="/api/auth/login">Login with GitHub</a>
      ) : (
        <form onSubmit={submit} noValidate>
          <Input label="personal access token (needs 'repo')" type="password" value={t} error={err} onChange={(e) => { setT(e.target.value); setErr(""); }} />
          <button className="btn">connect</button>
          <p className="hint" style={{ marginTop: 10 }}>Local mode: kept only in this tab. On the live site you get the real "Login with GitHub" button.</p>
        </form>
      )}
    </div>
  );
}

function NewRepo({ onCreated }) {
  const toast = useToast();
  const [f, setF] = useState({ name: "", description: "", visibility: "public", readme: true });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!validRepoName(f.name)) return setErr("Use 1-100 letters, numbers, dots, hyphens or underscores (no spaces).");
    setBusy(true);
    try {
      const repo = await createRepo({ name: f.name, description: f.description.trim(), isPrivate: f.visibility === "private", readme: f.readme });
      toast(`Created ${repo.full_name}`);
      onCreated(repo);
      setF({ name: "", description: "", visibility: "public", readme: true });
    } catch (x) { setErr(errMsg(x)); toast(errMsg(x), "error"); }
    setBusy(false);
  };
  return (
    <form onSubmit={submit} noValidate>
      <Input label="repository name *" value={f.name} error={err} onChange={(e) => { setF({ ...f, name: e.target.value }); setErr(""); }} />
      <Input label="description (optional)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
        <Dropdown value={f.visibility} onChange={(v) => setF({ ...f, visibility: v })} options={[["public", "public"], ["private", "private"]]} />
        <label className="chk"><input type="checkbox" checked={f.readme} onChange={(e) => setF({ ...f, readme: e.target.checked })} /><span>add a README</span></label>
      </div>
      <button className="btn" disabled={busy}>{busy ? "creating…" : "create repository"}</button>
    </form>
  );
}

export default function MyRepos() {
  const { user, loading, logout } = useGh();
  const [repos, setRepos] = useState(null);
  const toast = useToast();
  useEffect(() => { if (user) listMyRepos().then(setRepos).catch((e) => toast(errMsg(e), "error")); }, [user]);
  if (loading) return <Skeleton />;
  if (!user) return <Connect />;
  return (
    <div className="results">
      <div className="panel" style={{ borderTop: "none" }}>
        <div className="score">
          <img src={user.avatar_url} alt="" width="60" height="60" style={{ borderRadius: 6 }} />
          <div><h3>{user.name || user.login}</h3><p className="note">logged in as @{user.login}</p></div>
          <span style={{ flex: 1 }} />
          <button className="btn ghost" onClick={logout}>log out</button>
        </div>
      </div>
      <div className="panel">
        <div className="panel-header"><h2><span className="idx">07</span> create a new repository</h2></div>
        <NewRepo onCreated={(r) => setRepos((x) => [r, ...(x || [])])} />
      </div>
      <div className="panel">
        <div className="panel-header"><h2><span className="idx">08</span> your repositories {repos && `(${repos.length})`}</h2></div>
        <div className="repo-list">
          {!repos && <Skeleton />}
          {repos?.length === 0 && <p className="empty-note">No repositories yet. Create your first one above.</p>}
          {repos?.map((r) => <RepoRow key={r.id} r={r} onSelect={(x) => window.open(x.html_url, "_blank", "noopener")} />)}
        </div>
      </div>
    </div>
  );
}
