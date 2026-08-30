import { motion } from "framer-motion";
import { estimateTokens, type Session } from "../lib/store";

function Spark({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 80 24" className="spark">
      <motion.path
        d="M2 18 C 14 4, 22 22, 34 12 S 56 2, 78 10"
        fill="none" stroke={color} strokeWidth="2"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />
    </svg>
  );
}

const TOPICS = [
  { label: "AI & ML", pct: 45, color: "#7c8cf8" },
  { label: "Programming", pct: 25, color: "#4ecdc4" },
  { label: "Productivity", pct: 15, color: "#a0e7a0" },
  { label: "Other", pct: 15, color: "#f7b267" },
];

function Donut() {
  let acc = 0;
  return (
    <svg viewBox="0 0 42 42" className="donut">
      <circle cx="21" cy="21" r="15.9" fill="none" stroke="#262a3d" strokeWidth="6" />
      {TOPICS.map((t) => {
        const dash = `${t.pct} ${100 - t.pct}`;
        const el = (
          <circle
            key={t.label}
            cx="21" cy="21" r="15.9" fill="none"
            stroke={t.color} strokeWidth="6"
            strokeDasharray={dash}
            strokeDashoffset={-acc}
            transform="rotate(-90 21 21)"
          />
        );
        acc += t.pct;
        return el;
      })}
    </svg>
  );
}

export default function Analytics({ sessions }: { sessions: Session[] }) {
  const allMsgs = sessions.flatMap((s) => s.messages);
  const total = allMsgs.length;
  const files = allMsgs.filter((m) => m.attachment).length;
  const tokens = allMsgs.reduce((a, m) => a + estimateTokens(m.content), 0);
  const chats = sessions.length;

  const stats = [
    { label: "Total Messages", value: String(total), color: "#7c8cf8" },
    { label: "Files Uploaded", value: String(files), color: "#4ecdc4" },
    { label: "Tokens Used", value: tokens > 999 ? `${(tokens / 1000).toFixed(0)}K` : String(tokens), color: "#a0e7a0" },
    { label: "Total Chats", value: String(chats), color: "#f7b267" },
  ];

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="page-head">
        <h2>Usage Overview</h2>
        <button className="ghost-btn">This Week ⌄</button>
      </div>
      <div className="stats-grid">
        {stats.map((s, i) => (
          <motion.div key={s.label} className="stat-tile" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <span className="stat-label">{s.label}</span>
            <div className="stat-line">
              <b>{s.value}</b>
              <Spark color={s.color} />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="card dark-card">
        <h3>Top Topics</h3>
        <div className="donut-row">
          <Donut />
          <div className="donut-legend">
            {TOPICS.map((t) => (
              <div className="legend-row" key={t.label}>
                <span className="dot" style={{ background: t.color }} />
                {t.label}
                <b>{t.pct}%</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
