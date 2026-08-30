import { motion } from "framer-motion";
import { useState } from "react";
import { api, setAuth } from "../lib/api";

export default function AuthPage({ onAuthed }: { onAuthed: (username: string) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res: { ok: boolean; error?: string; token?: string; username?: string; name?: string } = mode === "login"
        ? await api.login(username, password)
        : { ...(await api.register(name, username, password)) };
      if (mode === "register" && res.ok) {
        // auto-login right after registration
        const l = await api.login(username, password);
        if (l.ok && l.token && l.username) {
          setAuth(l.token, l.username, l.name || name);
          onAuthed(l.name || name || l.username);
          return;
        }
      }
      if (!res.ok) {
        setError(res.error || "Something went wrong.");
      } else if (mode === "login" && res.token && res.username) {
        setAuth(res.token, res.username, res.name || "");
        onAuthed(res.name || username);
      }
    } catch {
      setError("⚠ Backend unreachable — start the FastAPI server on port 8000.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <motion.div className="auth-card" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
        <div className="auth-brand">
          <span className="brand-badge">AI¹</span>
          <h1>Strip AI</h1>
          <p>Your personal AI agent workspace</p>
        </div>

        <div className="auth-toggle">
          <button className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setError(""); }}>Login</button>
          <button className={mode === "register" ? "on" : ""} onClick={() => { setMode("register"); setError(""); }}>Register</button>
        </div>

        <form onSubmit={submit}>
          {mode === "register" && (
            <label className="auth-fld">
              <span>Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Khanish Kumar" required minLength={2} />
            </label>
          )}
          <label className="auth-fld">
            <span>Username</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. khanish" required minLength={3} />
          </label>
          <label className="auth-fld">
            <span>Password</span>
            <div className="pwd-wrap">
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={4}
              />
              <button
                type="button"
                className="pwd-eye"
                aria-label={showPwd ? "Hide password" : "Show password"}
                onClick={() => setShowPwd((v) => !v)}
              >
                {showPwd ? "🙈" : "👁"}
              </button>
            </div>
          </label>

          {error && <div className="auth-error">{error}</div>}

          <motion.button className="auth-btn" type="submit" disabled={busy} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
            {busy ? "Please wait…" : mode === "login" ? "Login →" : "Create Account →"}
          </motion.button>
        </form>

        <p className="auth-note">
          {mode === "login"
            ? "New here? Switch to Register to create your profile."
            : "Your chats, settings and history are saved to your profile automatically."}
        </p>
      </motion.div>
    </div>
  );
}
