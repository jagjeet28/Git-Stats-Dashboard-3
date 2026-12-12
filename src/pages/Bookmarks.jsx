import { Link } from "react-router-dom";
import { useStore } from "../store";
import { useToast } from "../context";

/* ---------- bookmarks: full CRUD on the Zustand store ---------- */
export default function Bookmarks() {
  const { bookmarks, updateNote, removeBookmark } = useStore();
  const toast = useToast();
  return (
    <div className="panel">
      <div className="panel-header"><h2><span className="idx">06</span> saved developers</h2></div>
      {bookmarks.length === 0 && <p className="empty-note">Nothing saved yet. Open a profile and press ★ bookmark.</p>}
      <div className="repo-list">{bookmarks.map((b) => (
        <div className="repo-row" style={{ gridTemplateColumns: "1fr auto auto", cursor: "default" }} key={b.login}>
          <div><Link className="rname" to={`/user/${b.login}`}>@{b.login}</Link>
            <input className="note-input" placeholder="add a note…" value={b.note} onChange={(e) => updateNote(b.login, e.target.value)} /></div>
          <Link className="btn ghost" to={`/user/${b.login}`}>open</Link>
          <button className="btn danger" onClick={() => { removeBookmark(b.login); toast(`Removed ${b.login}`, "error"); }}>delete</button>
        </div>
      ))}</div>
    </div>
  );
}

