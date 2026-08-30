import { motion } from "framer-motion";

export type PageId = "dashboard" | "chat" | "analytics" | "features" | "favorites" | "history" | "help" | "about" | "settings";

const NAV: { id: PageId; label: string; icon: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "🏠" },
  { id: "chat", label: "Chat", icon: "💬" },
  { id: "favorites", label: "Favorites", icon: "★" },
  { id: "history", label: "History", icon: "🕘" },
  { id: "help", label: "Help", icon: "❓" },
  { id: "about", label: "About", icon: "ℹ" },
];

export default function Sidebar({
  page,
  username,
  onNavigate,
  onNewChat,
  onLogout,
}: {
  page: PageId;
  username: string;
  onNavigate: (p: PageId) => void;
  onNewChat: () => void;
  onLogout: () => void;
}) {
  return (
    <aside className="sidebar">
      <div className="side-brand">
        <span className="brand-badge">AI¹</span>
        <div className="side-meta">
          <div className="side-title">Strip AI</div>
          <div className="side-sub">Your Personal AI Agent</div>
        </div>
      </div>

      <motion.button className="new-chat" onClick={onNewChat} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
        ＋<span className="side-new-label"> New Chat</span>
      </motion.button>

      <nav className="side-nav">
        {NAV.map((item) => (
          <button
            key={item.id}
            className={`side-item ${page === item.id ? "active" : ""}`}
            onClick={() => onNavigate(item.id)}
          >
            <span className="side-icon">{item.icon}</span>
            <span className="side-label">{item.label}</span>
          </button>
        ))}
        <button
          className={`side-item ${page === "settings" ? "active" : ""}`}
          onClick={() => onNavigate("settings")}
        >
          <span className="side-icon">⚙</span>
          <span className="side-label">Settings</span>
        </button>
        <button className="side-item logout" onClick={onLogout} title="Log out of Strip AI">
          <span className="side-icon">🚪</span>
          <span className="side-label">Logout</span>
        </button>
      </nav>

      <div className="side-user">
        <span className="side-avatar">{(username[0] || "U").toUpperCase()}</span>
        <div className="side-meta">
          <div className="side-user-name">{username}</div>
          <div className="side-user-plan">Free Plan</div>
        </div>
        <span className="side-caret">⌃</span>
      </div>
    </aside>
  );
}
