import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { saveSettings, type Settings } from "../lib/store";

interface Props {
  open: boolean;
  settings: Settings;
  onChange: (s: Settings) => void;
  onClose: () => void;
  onClearAll: () => void;
}

const TOKEN_MAP = { Short: 300, Medium: 1024, Long: 2048 } as const;

export default function SettingsPanel({ open, settings, onChange, onClose, onClearAll }: Props) {
  const [tab, setTab] = useState<"general" | "model" | "keys" | "appearance">("general");
  const [saved, setSaved] = useState(false);

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    onChange({ ...settings, [key]: value });
  }

  function save() {
    saveSettings(settings);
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
    <AnimatePresence>
      {open && (
        <motion.aside
          className="settings-panel"
          initial={{ x: 380, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 380, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
        >
          <div className="sp-head">
            <h2>Settings</h2>
            <button className="x-btn" onClick={onClose}>✕</button>
          </div>
          <div className="tabs">
            {(["general", "model", "keys", "appearance"] as const).map((t) => (
              <button key={t} className={`tab ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>
                {t === "general" ? "General" : t === "model" ? "Model" : t === "keys" ? "API Keys" : "Appearance"}
              </button>
            ))}
          </div>
          {tab === "general" && (
            <div className="panel-body">
              <label className="fld">
                <span>Response Length</span>
                <select
                  value={settings.responseLength}
                  onChange={(e) => {
                    const v = e.target.value as Settings["responseLength"];
                    set("responseLength", v);
                    set("maxTokens", TOKEN_MAP[v]);
                  }}
                >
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
            </div>
          )}

          {tab === "model" && (
            <div className="panel-body">
              <div className="row"><span>Temperature</span><b className="val">{settings.temperature.toFixed(1)}</b></div>
              <input className="slider" type="range" min={0} max={1} step={0.1}
                value={settings.temperature} onChange={(e) => set("temperature", Number(e.target.value))} />
              <div className="row"><span>Max Tokens</span><span className="val">{settings.maxTokens}</span></div>
              <input className="slider" type="range" min={256} max={4096} step={128}
                value={settings.maxTokens} onChange={(e) => set("maxTokens", Number(e.target.value))} />
              <label className="fld">
                <span>Default Language</span>
                <select value={settings.defaultLanguage} onChange={(e) => set("defaultLanguage", e.target.value)}>
                  <option>English</option><option>Hinglish</option><option>Spanish</option>
                </select>
              </label>
              <div className="row"><span>Enable Voice Input</span><Toggle on={settings.voiceEnabled} onClick={() => set("voiceEnabled", !settings.voiceEnabled)} /></div>
              <div className="row"><span>Save Chat History</span><Toggle on={settings.saveHistory} onClick={() => set("saveHistory", !settings.saveHistory)} /></div>
              <div className="row"><span>Show Examples</span><Toggle on={settings.showExamples} onClick={() => set("showExamples", !settings.showExamples)} /></div>
              <button className="danger-btn" onClick={onClearAll}>🗑 Clear All Chats</button>
            </div>
          )}

          {tab === "keys" && (
            <div className="panel-body">
              <p className="hint">API keys live in <code>backend/.env</code> and never reach the browser:</p>
              <div className="key-row"><span>GROQ_API_KEY</span><i>server-side</i></div>
              <div className="key-row"><span>GEMINI_API_KEY</span><i>optional</i></div>
              <div className="key-row"><span>OPENAI_API_KEY</span><i>optional</i></div>
              <div className="key-row"><span>OPENROUTER_API_KEY</span><i>optional</i></div>
            </div>
          )}

          {tab === "appearance" && (
            <div className="panel-body">
              <p className="hint">Strip AI uses the dark workspace theme. A light theme is planned for a future release.</p>
              <div className="theme-preview"><span className="tp-a" /><span className="tp-b" /><span className="tp-c" /></div>
            </div>
          )}

          <div className="sp-foot">
            <button className="save-btn" onClick={save}>{saved ? "✓ Saved" : "Save Settings"}</button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

