import { useState } from "react";
import { motion } from "framer-motion";
import type { Session } from "../lib/store";

const SUGGESTED = ["AI & ML", "Programming", "Productivity", "Other"];

export default function TagsPage({
  sessions,
  onTag,
  onOpen,
}: {
  sessions: Session[];
  onTag: (sessionId: string, tag: string) => void;
  onOpen: (id: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const allTags = [...new Set(sessions.map((s) => s.tag).filter(Boolean))];

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="page-head"><h2>Tags</h2></div>
      <div className="chip-row">
        {allTags.map((t) => (
          <button key={t} className={`chip ${filter === t ? "on" : ""}`} onClick={() => setFilter(filter === t ? "" : t)}>{t}</button>
        ))}
        {allTags.length === 0 && <span className="muted">No tags yet — tag a conversation below.</span>}
      </div>
      {sessions
        .filter((s) => !filter || s.tag === filter)
        .map((s) => (
          <motion.div key={s.id} className="hist-row" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ backgroundColor: "rgba(124,140,248,0.08)" }} onClick={() => onOpen(s.id)}>
            <span className="hist-ico">🔖</span>
            <div className="hist-info">
              <b>{s.title}</b>
              <i>tag: {s.tag || "none"}</i>
            </div>
            <div className="chip-row small">
              {SUGGESTED.map((t) => (
                <button
                  key={t}
                  className={`chip mini ${s.tag === t ? "on" : ""}`}
                  onClick={(e) => { e.stopPropagation(); onTag(s.id, s.tag === t ? "" : t); }}
                >{t}</button>
              ))}
            </div>
          </motion.div>
        ))}
      {sessions.length === 0 && <p className="muted">Start a chat first, then tag it here.</p>}
    </motion.div>
  );
}
