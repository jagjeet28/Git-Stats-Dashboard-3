import { Component, memo, useEffect, useMemo } from "react";

export const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "m" : n >= 1e3 ? (n / 1e3).toFixed(1) + "k" : String(n));
const COLORS = { JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572A5", Java: "#b07219", "C++": "#f34b7d", C: "#555555", Go: "#00ADD8", HTML: "#e34c26", CSS: "#563d7c", Shell: "#89e051" };
export const langColor = (l) => {
  if (COLORS[l]) return COLORS[l];
  let h = 0;
  for (let i = 0; i < l.length; i++) h = l.charCodeAt(i) + ((h << 5) - h);
  return `hsl(${Math.abs(h) % 360},55%,55%)`;
};

// reusable input with validation message
export const Input = ({ label, error, ...p }) => (
  <label className="field"><span>{label}</span><input {...p} />{error && <em className="ferr">{error}</em>}</label>
);

export function Modal({ open, onClose, children }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  if (!open) return null;
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

export function Dropdown({ value, onChange, options }) {
  return <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
}

export function ProfileCard({ user }) {
  const joined = new Date(user.created_at).toLocaleDateString(undefined, { year: "numeric", month: "short" });
  return (
    <div className="profile-card">
      <img src={`${user.avatar_url}&s=160`} alt={`${user.login} avatar`} />
      <div className="profile-main">
        <h3>{user.name || user.login}</h3>
        <p className="login">@{user.login}</p>
        {user.bio && <p className="bio">{user.bio}</p>}
        <div className="profile-stats">
          <div><b>{fmt(user.followers)}</b><span>followers</span></div>
          <div><b>{fmt(user.following)}</b><span>following</span></div>
          <div><b>{fmt(user.public_repos)}</b><span>repos</span></div>
        </div>
        <p className="profile-meta">joined {joined}{user.location ? ` · ${user.location}` : ""}</p>
      </div>
    </div>
  );
}

export function Heatmap({ events }) {
  const { days, streak, total } = useMemo(() => {
    const counts = {};
    events.forEach((ev) => { const k = ev.created_at.slice(0, 10); counts[k] = (counts[k] || 0) + 1; });
    const days = [];
    for (let i = 89; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = d.toISOString().slice(0, 10); days.push({ k, n: counts[k] || 0 }); }
    let streak = 0;
    for (let i = days.length - 1; i >= 0 && days[i].n > 0; i--) streak++;
    return { days, streak, total: days.reduce((s, d) => s + d.n, 0) };
  }, [events]);
  const max = Math.max(1, ...days.map((d) => d.n));
  const lvl = (n) => (n === 0 ? 0 : n / max > 0.75 ? 4 : n / max > 0.5 ? 3 : n / max > 0.2 ? 2 : 1);
  return (
    <>
      <div className="panel-header"><h2><span className="idx">04</span> contribution matrix</h2><div className="streak-badge">{streak}-day streak · {fmt(total)} events</div></div>
      <div className="heatmap-wrap"><div className="heatmap">{days.map((d) => <span key={d.k} className="hcell" data-lvl={lvl(d.n)} title={`${d.k}: ${d.n}`} />)}</div></div>
      <p className="note">Approximated from public events (last ~90 days).</p>
    </>
  );
}

export const USER_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

// Error boundary: catches render errors of child components and shows a fallback UI
export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="form-box">
        <h3 style={{ color: "var(--text-bright)" }}>Something went wrong</h3>
        <p className="bio">{this.state.error.message}</p>
        <button className="btn" onClick={() => this.setState({ error: null })}>try again</button>
      </div>
    );
  }
}

export const Skeleton = () => (
  <div className="skel-wrap" aria-busy="true" aria-label="loading">
    <div className="skel big" /><div className="skel" /><div className="skel" /><div className="skel short" />
  </div>
);

// React.memo: a row re-renders only when its own repo changes
export const RepoRow = memo(function RepoRow({ r, onSelect }) {
  return (
    <div className="repo-row" onClick={() => onSelect(r)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onSelect(r)}>
      <div><span className="rname">{r.name}</span>{r.private && <span className="badge">private</span>}{r.description && <span className="rdesc">{r.description}</span>}</div>
      <div className="rlang">{r.language ? <><span className="lang-dot" style={{ background: langColor(r.language) }} />{r.language}</> : "—"}</div>
      <div className="rstat">★ <b>{fmt(r.stargazers_count)}</b></div>
      <div className="rstat">⑂ <b>{fmt(r.forks_count)}</b></div>
    </div>
  );
});

// Our own feature: developer score out of 100 + badge
export function ScoreCard({ user, repos, events }) {
  const { score, badge } = useMemo(() => {
    const stars = repos.reduce((s, r) => s + r.stargazers_count, 0);
    const raw = Math.min(30, Math.log10(user.followers + 1) * 10) + Math.min(30, Math.log10(stars + 1) * 10) + Math.min(20, user.public_repos / 2) + Math.min(20, events.length / 5);
    const score = Math.round(raw);
    const badge = score >= 75 ? "Open Source Star" : score >= 50 ? "Active Builder" : score >= 25 ? "Rising Developer" : "Getting Started";
    return { score, badge };
  }, [user, repos, events]);
  return (
    <div className="score">
      <div className="ring" style={{ "--p": score }}><b>{score}</b></div>
      <div><h3>{badge}</h3><p className="note">Developer score out of 100, from followers, stars, repos and recent activity.</p></div>
    </div>
  );
}
