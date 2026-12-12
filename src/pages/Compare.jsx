import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useProfile } from "../hooks";
import { Input, ProfileCard, Skeleton, USER_RE, fmt } from "../components";

/* ---------- compare: two dynamic params ---------- */
export function CompareForm() {
  const [a, setA] = useState(""); const [b, setB] = useState(""); const [err, setErr] = useState("");
  const nav = useNavigate();
  const go = (e) => { e.preventDefault(); if (!USER_RE.test(a) || !USER_RE.test(b)) return setErr("Both usernames must be valid."); nav(`/compare/${a}/${b}`); };
  return (
    <form className="form-box" onSubmit={go}>
      <Input label="first username" value={a} onChange={(e) => { setA(e.target.value); setErr(""); }} />
      <Input label="second username" value={b} onChange={(e) => { setB(e.target.value); setErr(""); }} error={err} />
      <button className="btn">compare</button>
    </form>
  );
}
export function Compare() {
  const { a, b } = useParams();
  const pa = useProfile(a); const pb = useProfile(b);
  if (pa.loading || pb.loading) return <Skeleton />;
  const err = pa.error || pb.error;
  if (err) return <div className="status-line err">✕ {err.message}</div>;
  const sum = (r, k) => r.reduce((s, x) => s + x[k], 0);
  const rows = [["followers", pa.user.followers, pb.user.followers], ["public repos", pa.user.public_repos, pb.user.public_repos], ["total stars", sum(pa.repos, "stargazers_count"), sum(pb.repos, "stargazers_count")], ["total forks", sum(pa.repos, "forks_count"), sum(pb.repos, "forks_count")]];
  return (
    <div className="results">
      <div className="profiles-grid"><ProfileCard user={pa.user} /><ProfileCard user={pb.user} /></div>
      <div className="panel"><div className="panel-header"><h2><span className="idx">05</span> head to head</h2></div>
        <div className="compare-table">{rows.map(([l, x, y]) => (
          <div className="crow" key={l}><div className={`val left ${x > y ? "win" : ""}`}>{fmt(x)}</div><div className="label">{l}</div><div className={`val right ${y > x ? "win" : ""}`}>{fmt(y)}</div></div>
        ))}</div>
      </div>
    </div>
  );
}

