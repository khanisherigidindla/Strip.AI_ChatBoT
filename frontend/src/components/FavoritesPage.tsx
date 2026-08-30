import { motion } from "framer-motion";
import type { Session } from "../lib/store";

export default function FavoritesPage({
  sessions,
  onOpen,
  onUnstar,
}: {
  sessions: Session[];
  onOpen: (id: string) => void;
  onUnstar: (sessionId: string, msgId: string) => void;
}) {
  const starred = sessions.flatMap((s) =>
    s.messages.filter((m) => m.liked === 1).map((m) => ({ session: s, msg: m }))
  );

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="page-head"><h2>Favorites</h2></div>
      {starred.length === 0 && <p className="muted">Mark good answers with 👍 in a chat and they appear here.</p>}
      {starred.map(({ session, msg }) => (
        <motion.div
          key={msg.id}
          className="hist-row"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ backgroundColor: "rgba(124,140,248,0.08)" }}
          onClick={() => onOpen(session.id)}
        >
          <span className="hist-ico">★</span>
          <div className="hist-info">
            <b>{msg.content.slice(0, 80)}{msg.content.length > 80 ? "…" : ""}</b>
            <i>from "{session.title}" · {msg.time}</i>
          </div>
          <button className="hist-del" title="Remove from favorites" onClick={(e) => { e.stopPropagation(); onUnstar(session.id, msg.id); }}>✕</button>
        </motion.div>
      ))}
    </motion.div>
  );
}
