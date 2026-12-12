import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth, useToast } from "../context";
import { Input } from "../components";

/* ---------- auth: validated login form + protected route ---------- */
export default function Login() {
  const { login } = useAuth(); const nav = useNavigate(); const loc = useLocation(); const toast = useToast();
  const [f, setF] = useState({ name: "", pass: "" }); const [errs, setErrs] = useState({});
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 3) er.name = "Name must be at least 3 characters.";
    if (f.pass.length < 6) er.pass = "Password must be at least 6 characters.";
    setErrs(er);
    if (Object.keys(er).length) return;
    login(f.name.trim()); toast(`Welcome, ${f.name.trim()}`);
    nav(loc.state?.from || "/bookmarks", { replace: true });
  };
  return (
    <form className="form-box" onSubmit={submit} noValidate>
      <Input label="name" value={f.name} error={errs.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <Input label="password" type="password" value={f.pass} error={errs.pass} onChange={(e) => setF({ ...f, pass: e.target.value })} />
      <button className="btn">login</button>
    </form>
  );
}
