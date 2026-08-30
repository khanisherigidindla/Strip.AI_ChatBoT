import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Session } from "../lib/store";

function when(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return `Today, ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

export default function HistoryPage({
  sessions,
  currentId,
  onOpen,
  onDelete,
}: {
  sessions: Session[];
  currentId: string;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const list = useMemo(
    () => [...sessions].sort((a, b) => b.updatedAt - a.updatedAt).filter((s) => s.title.toLowerCase().includes(q.toLowerCase())),
    [sessions, q]
  );

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="page-head"><h2>Chat History</h2></div>
      <input className="search-box" placeholder="Search conversations..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="hist-list">
        {list.map((s) => (
          <motion.div
            key={s.id}
            className={`hist-row ${s.id === currentId ? "current" : ""}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ backgroundColor: "rgba(124,140,248,0.08)" }}
            onClick={() => onOpen(s.id)}
          >
            <span className="hist-ico">🕘</span>
            <div className="hist-info">
              <b>{s.title}</b>
              <i>{when(s.updatedAt)}</i>
            </div>
            <button
              className="hist-del"
              title="Delete conversation"
              onClick={(e) => { e.stopPropagation(); onDelete(s.id); }}
            >🗑</button>
          </motion.div>
        ))}
        {list.length === 0 && <p className="muted">No conversations found.</p>}
      </div>
    </motion.div>
  );
}
