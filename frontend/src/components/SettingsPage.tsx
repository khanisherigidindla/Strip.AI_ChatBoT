import { motion } from "framer-motion";
import { useState } from "react";
import { api, getApiKeys, saveApiKeys, type ApiKeys } from "../lib/api";
import { saveSettings, type Session, type Settings } from "../lib/store";
import FeaturesPage from "./FeaturesPage";
import Analytics from "./Analytics";

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  username: string;
  sessions: Session[];
  onClearAll: () => void;
  onLogout: () => void;
}

const TOKEN_MAP = { Short: 300, Medium: 1024, Long: 2048 } as const;

const KEY_PROVIDERS: { id: keyof ApiKeys; label: string; hint: string; link: string }[] = [
  { id: "groq", label: "Groq", hint: "Free & fast — Llama models (recommended)", link: "https://console.groq.com/keys" },
  { id: "gemini", label: "Google Gemini", hint: "Free tier available — also powers vision", link: "https://aistudio.google.com/apikey" },
  { id: "openrouter", label: "OpenRouter", hint: "Access 100+ models with one key", link: "https://openrouter.ai/keys" },
  { id: "openai", label: "OpenAI", hint: "GPT models (paid)", link: "https://platform.openai.com/api-keys" },
];

export default function SettingsPage({ settings, onChange, username, sessions, onClearAll, onLogout }: Props) {
  const [tab, setTab] = useState<"general" | "model" | "keys" | "features" | "analytics" | "account" | "appearance">("general");
  const [saved, setSaved] = useState(false);
  const [keys, setKeys] = useState<ApiKeys>(() => getApiKeys());
  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwdMsg, setPwdMsg] = useState("");
  const [pwdOk, setPwdOk] = useState(false);

  async function changePassword() {
    setPwdMsg("");
    if (!oldPwd || !newPwd) { setPwdMsg("Fill in both fields."); return; }
    try {
      const res = await api.changePassword(oldPwd, newPwd);
      if (res.ok) {
        setPwdOk(true);
        setPwdMsg("✓ Password changed successfully.");
        setOldPwd(""); setNewPwd("");
      } else {
        setPwdOk(false);
        setPwdMsg(res.error || "Could not change password.");
      }
    } catch {
      setPwdOk(false);
      setPwdMsg("Backend unreachable — is the server running?");
    }
  }

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    onChange({ ...settings, [key]: value });
  }

  async function save() {
    saveSettings(settings);
    try { await api.pushSettings(settings); } catch { /* offline ok */ }
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  }

  function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
    return (
      <button className={`tgl ${on ? "on" : ""}`} onClick={onClick}>
        <span className="knob" />
      </button>
    );
  }

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="page-head"><h1>⚙ Settings</h1></div>

      <div className="settings-page">
        <div className="tabs">
          {(["general", "model", "keys", "features", "analytics", "account", "appearance"] as const).map((t) => (
            <button key={t} className={`tab ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>
              {t === "keys" ? "API Keys" : t === "features" ? "GPT Features" : t === "analytics" ? "Analytics" : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {tab === "features" && (
          <div className="panel-embed">
            <FeaturesPage />
          </div>
        )}

        {tab === "analytics" && (
          <div className="panel-embed">
            <Analytics sessions={sessions} />
          </div>
        )}

        {tab === "general" && (
          <div className="panel-body">
            <label className="fld">
              <span>Response Length</span>
              <select value={settings.responseLength} onChange={(e) => { const v = e.target.value as Settings["responseLength"]; set("responseLength", v); set("maxTokens", TOKEN_MAP[v]); }}>
                <option>Short</option><option>Medium</option><option>Long</option>
              </select>
            </label>
            <label className="fld">
              <span>Output Language</span>
              <select value={settings.outputLanguage} onChange={(e) => set("outputLanguage", e.target.value)}>
                <option>English</option><option>Hinglish</option><option>Spanish</option><option>French</option><option>German</option><option>Hindi</option>
              </select>
            </label>
            <div className="row"><span>Use Examples</span><Toggle on={settings.useExamples} onClick={() => set("useExamples", !settings.useExamples)} /></div>
            <div className="row"><span>Structured Output</span><Toggle on={settings.structuredOutput} onClick={() => set("structuredOutput", !settings.structuredOutput)} /></div>
            <div className="row"><span>Bullet Points</span><Toggle on={settings.bulletPoints} onClick={() => set("bulletPoints", !settings.bulletPoints)} /></div>
            <div className="row"><span>Show Quick Actions</span><Toggle on={settings.showExamples} onClick={() => set("showExamples", !settings.showExamples)} /></div>
          </div>
        )}

        {tab === "model" && (
          <div className="panel-body">
            <label className="fld">
              <span>AI Model</span>
              <select value={settings.model} onChange={(e) => set("model", e.target.value)}>
                <option value="openai/gpt-oss-120b">GPT-OSS 120B (best)</option>
                <option value="openai/gpt-oss-20b">GPT-OSS 20B (fast)</option>
                <option value="openai/gpt-oss-safeguard-20b">GPT-OSS Safeguard 20B</option>
              </select>
            </label>
            <div className="row"><span>Temperature — creativity</span><b className="val">{settings.temperature.toFixed(1)}</b></div>
            <input className="slider" type="range" min={0} max={1} step={0.1} value={settings.temperature} onChange={(e) => set("temperature", Number(e.target.value))} />
            <div className="row"><span>Max Tokens — reply length</span><span className="val">{settings.maxTokens}</span></div>
            <input className="slider" type="range" min={256} max={4096} step={128} value={settings.maxTokens} onChange={(e) => set("maxTokens", Number(e.target.value))} />
            <div className="row"><span>Voice Input 🎙</span><Toggle on={settings.voiceEnabled} onClick={() => set("voiceEnabled", !settings.voiceEnabled)} /></div>
            <div className="row"><span>Sync & Save Chat History</span><Toggle on={settings.saveHistory} onClick={() => set("saveHistory", !settings.saveHistory)} /></div>
            <p className="hint">Multi-provider failover is always on: Groq → OpenRouter → OpenAI → Gemini, so chats keep working even if one API key fails.</p>
          </div>
        )}

        {tab === "keys" && (
          <div className="panel-body">
            <p className="hint">
              Paste your own API keys below — they are stored only in <b>your browser</b> and sent directly to the
              backend with each chat request. Keys from here override the server's .env keys. Multi-provider
              failover (Groq → OpenRouter → OpenAI → Gemini) always applies, so add at least one free key.
            </p>
            {KEY_PROVIDERS.map((p) => (
              <label className="fld" key={p.id}>
                <span>
                  {p.label} — <a className="key-link" href={p.link} target="_blank" rel="noreferrer">get a free key ↗</a>
                  <i className="key-hint"> {p.hint}</i>
                </span>
                <input
                  type="password"
                  placeholder={`Paste your ${p.label} API key...`}
                  value={keys[p.id] || ""}
                  onChange={(e) => setKeys({ ...keys, [p.id]: e.target.value })}
                  autoComplete="off"
                />
              </label>
            ))}
            <div className="sp-foot" style={{ marginTop: 4 }}>
              <button className="save-btn" onClick={() => { saveApiKeys(keys); window.alert("API keys saved to this browser."); }}>
                🔑 Save API Keys
              </button>
            </div>
          </div>
        )}

        {tab === "account" && (
          <div className="panel-body">
            <div className="row"><span>Signed in as</span><b className="val">{username}</b></div>
            <div className="row"><span>Plan</span><b className="val">Free</b></div>

            <div className="pwd-section">
              <b className="pwd-title">Change Password</b>
              <p className="hint">For security, your saved password is encrypted and cannot be viewed — but you can reveal what you type here before saving, and set a new password.</p>
              <label className="fld">
                <span>Current password</span>
                <div className="pwd-wrap">
                  <input
                    type={showOld ? "text" : "password"}
                    placeholder="Enter current password"
                    value={oldPwd}
                    onChange={(e) => setOldPwd(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button type="button" className="pwd-eye" aria-label="Show current password" onClick={() => setShowOld((v) => !v)}>
                    {showOld ? "🙈" : "👁"}
                  </button>
                </div>
              </label>
              <label className="fld">
                <span>New password (min 4 characters)</span>
                <div className="pwd-wrap">
                  <input
                    type={showNew ? "text" : "password"}
                    placeholder="Enter new password"
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    autoComplete="new-password"
                  />
                  <button type="button" className="pwd-eye" aria-label="Show new password" onClick={() => setShowNew((v) => !v)}>
                    {showNew ? "🙈" : "👁"}
                  </button>
                </div>
              </label>
              {pwdMsg && <div className={`pwd-msg ${pwdOk ? "ok" : ""}`}>{pwdMsg}</div>}
              <button className="save-btn" onClick={changePassword}>🔑 Update Password</button>
            </div>

            <button className="danger-btn" onClick={onClearAll}>🗑 Clear All Chats</button>
            <button className="ghost-btn" onClick={onLogout}>🚪 Logout</button>
          </div>
        )}

        {tab === "appearance" && (
          <div className="panel-body">
            <p className="hint">Pick the theme for the whole workspace. It applies instantly and is saved with your settings.</p>
            <div className="theme-row">
              <button
                className={`theme-card ${settings.theme === "dark" ? "on" : ""}`}
                onClick={() => set("theme", "dark")}
              >
                <span className="theme-preview dark"><span className="tp-a" /><span className="tp-b" /><span className="tp-c" /></span>
                <b>Dark</b>
                <i>{settings.theme === "dark" ? "✓ Active" : "Deep navy workspace"}</i>
              </button>
              <button
                className={`theme-card ${settings.theme === "light" ? "on" : ""}`}
                onClick={() => set("theme", "light")}
              >
                <span className="theme-preview light"><span className="tp-a" /><span className="tp-b" /><span className="tp-c" /></span>
                <b>Light</b>
                <i>{settings.theme === "light" ? "✓ Active" : "Clean bright workspace"}</i>
              </button>
            </div>
          </div>
        )}

        <div className="sp-foot">
          <button className="save-btn" onClick={save}>{saved ? "✓ Saved" : "Save Settings"}</button>
        </div>
      </div>
    </motion.div>
  );
}
