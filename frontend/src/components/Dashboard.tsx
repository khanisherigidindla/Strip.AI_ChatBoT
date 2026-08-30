import { motion } from "framer-motion";
import { CHAT_ACTIONS, DASH_FEATURES, type Session } from "../lib/store";

export default function Dashboard({
  sessions,
  username,
  onChat,
  onHistory,
}: {
  sessions: Session[];
  username: string;
  onChat: () => void;
  onHistory: () => void;
}) {
  const recent = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4);

  function quickAction(prompt: string) {
    // Open chat; if a prompt exists, the chat area runs it immediately.
    window.dispatchEvent(new CustomEvent("stripai-quick", { detail: prompt }));
    onChat();
  }

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="dash-hero clean">
        <h1>Welcome back, {username} 👋</h1>
        <p className="muted">Pick up right where you left off, or start something new.</p>
        <div className="dash-actions">
          <motion.button className="share-btn" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={onChat}>💬 New Chat</motion.button>
          <motion.button className="ghost-btn" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={onHistory}>🕘 My History</motion.button>
        </div>
      </div>

      <div className="page-head"><h2>⚡ Jump into a chat</h2></div>
      <div className="dash-actions-grid">
        {CHAT_ACTIONS.map((a, i) => (
          <motion.button
            key={a.title}
            className={`action-card ac${i}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            whileHover={{ y: -3 }}
            onClick={() => quickAction(a.prompt)}
          >
            <span className="ac-icon">{a.icon}</span>
            <span className="ac-copy">
              <b>{a.title}</b>
              <i>{a.sub}</i>
            </span>
          </motion.button>
        ))}
      </div>

      <div className="page-head"><h2>✨ Chat features</h2></div>
      <div className="dash-features">
        {DASH_FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            className="dash-feature"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <span className="df-icon">{f.icon}</span>
            <div>
              <b>{f.title}</b>
              <p className="muted">{f.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {recent.length > 0 && (
        <>
          <div className="page-head"><h2>🕘 Resume a recent chat</h2></div>
          <div className="recent-grid">
            {recent.map((s, i) => (
              <motion.button
                key={s.id}
                className="recent-card"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                onClick={() => window.dispatchEvent(new CustomEvent("stripai-open", { detail: s.id }))}
              >
                <b className="recent-title">{s.title || "Untitled chat"}</b>
                <span className="muted recent-meta">
                  {s.messages.length} messages · {new Date(s.updatedAt).toLocaleDateString()}
                </span>
              </motion.button>
            ))}
          </div>
        </>
      )}
    </motion.div>
  );
}
