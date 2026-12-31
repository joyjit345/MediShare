import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck, Pill, ArrowLeft } from "lucide-react";
import { useAuth } from "./AuthContext";
import { publicApi, errorMessage } from "./api";
import Brand from "./Brand";

export default function AuthPage({ register = false }) {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "donor", organizationName: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const field = (key) => ({ value: form[key], onChange: e => setForm(f => ({ ...f, [key]: e.target.value })) });
  if (user) return <Navigate to="/dashboard" replace />;
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      if (register) {
        await publicApi.post("/auth/register", form);
        setNotice("Account created. Sign in to submit your organisation verification.");
        setForm(f => ({ ...f, password: "" }));
      } else {
        await login({ email: form.email, password: form.password });
        navigate("/dashboard", { replace: true });
      }
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  return <div className="ms-portal ms-auth">
    <section className="ms-auth-art">
      <Brand/>
      <div className="ms-auth-copy">
        <div className="ms-icon ms-mint"><Pill size={26}/></div>
        <h1>Making essential medicines accessible to everyone.</h1>
        <p>Connect surplus inventory and documented need through verified organisations.</p>
        <div className="ms-auth-trust"><ShieldCheck size={19}/> Review before redistribution</div>
      </div>
      <span className="ms-muted">MediShare · Hackathon prototype</span>
    </section>
    <section className="ms-auth-form">
      <Link className="ms-back" to="/"><ArrowLeft size={16}/> Back to homepage</Link>
      <form onSubmit={submit} className="ms-auth-card">
        <h2>{register ? "Join MediShare" : "Welcome back"}</h2>
        <p className="ms-muted">{register ? "Register your donor or NGO organisation." : "Sign in to your organisation workspace."}</p>
        {error && <div className="ms-alert ms-error" role="alert">{error}</div>}
        {notice && <div className="ms-alert" role="status">{notice} <Link to="/login">Sign in</Link></div>}
        {register && <>
          <label>Full name<input required autoComplete="name" {...field("name")}/></label>
          <label>Organisation name<input required {...field("organizationName")}/></label>
          <label>Organisation role<select {...field("role")}><option value="donor">Donor organisation</option><option value="ngo">NGO / clinic</option></select></label>
        </>}
        <label>Email address<input type="email" required autoComplete="email" {...field("email")}/></label>
        <label>Password<input type="password" required minLength={register ? 8 : undefined} autoComplete={register ? "new-password" : "current-password"} {...field("password")}/></label>
        <button className="ms-btn ms-primary ms-full" disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}<ArrowRight size={18}/></button>
        <p className="ms-muted">{register ? "Already registered?" : "New to MediShare?"} <Link to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create account"}</Link></p>
        <small className="ms-muted">Use synthetic organisation information only.</small>
      </form>
    </section>
  </div>;
}
