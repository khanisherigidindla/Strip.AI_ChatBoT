import { motion } from "framer-motion";

const FEATURES: { icon: string; title: string; desc: string; tag?: string }[] = [
  { icon: "🗣", title: "Voice Input", desc: "Speak instead of type. Click the mic in the message bar and your words are transcribed live (Chrome/Edge).", tag: "ChatGPT-style" },
  { icon: "📎", title: "File Upload & Read", desc: "Attach PDF, TXT, CSV, JSON or MD from the message bar. Strip AI reads the file and answers questions about it.", tag: "ChatGPT-style" },
  { icon: "👥", title: "Multi-Agent Tabs", desc: "Run several independent agents at once. Each tab has its own chat, uploads and memory — switch between tasks without stopping anything.", tag: "UNIQUE · not in other GPTs" },
  { icon: "🔄", title: "Regenerate", desc: "Hover any answer and click ⟳ to ask the model to try the same prompt again from scratch.", tag: "ChatGPT-style" },
  { icon: "⧉", title: "Copy Answer", desc: "One click copies any response to the clipboard for sharing.", tag: "ChatGPT-style" },
  { icon: "👍👎", title: "Feedback + Favorites", desc: "Rate responses good/bad. Liked answers are saved to your Favorites page for quick recall.", tag: "ChatGPT-style" },
  { icon: "🎛", title: "Model Switcher", desc: "Pick between different models (GPT-OSS 120B / 20B / Safeguard) from the chat header per conversation.", tag: "ChatGPT-style" },
  { icon: "🌡", title: "Fine-Tuned Settings", desc: "Control temperature, response length and max tokens in Settings — every answer obeys them.", tag: "ChatGPT-style" },
  { icon: "▥", title: "Usage Analytics", desc: "Real-time dashboard of messages, files, tokens and chats drawn from your actual sessions.", tag: "ChatGPT-style" },
  { icon: "🕘", title: "History & Search", desc: "Every conversation is saved and searchable. Reopen any chat in a new agent tab from History.", tag: "ChatGPT-style" },
];

export default function FeaturesPage() {
  return (
    <motion.div className="page wait" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="page-head">
        <h2>GPT Features</h2>
        <span className="muted">Everything ChatGPT does — plus our multi-agent edge.</span>
      </div>

      <div className="card dark-card" style={{ marginBottom: 18 }}>
        <h3>✨ Built-in like ChatGPT</h3>
        <p className="muted">
          Strip AI brings the familiar ChatGPT experience — voice input, reading uploaded files, regenerate, copy, feedback,
          model switching, fine-tuned settings, history and analytics — into one clean dark workspace.
        </p>
      </div>

      <div className="feature-grid">
        {FEATURES.map((f, i) => (
          <motion.div className="feature-card" key={f.title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <div className="feature-icon">{f.icon}</div>
            <b className="feature-title">{f.title}</b>
            <p className="muted feature-desc">{f.desc}</p>
            {f.tag && <span className={`feature-tag ${f.tag.startsWith("UNIQUE") ? "unique" : ""}`}>{f.tag}</span>}
          </motion.div>
        ))}
      </div>

      <div className="card dark-card" style={{ marginTop: 18 }}>
        <h3>🚀 Our advantage over other GPT models</h3>
        <p className="muted">
          Most GPT-style tools let you run one conversation at a time. Strip AI's <b>Multi-Agent tabs</b> let you run several
          independent agents side-by-side — each with its own chat, file context and model — so you can search in one tab while
          uploading documents and working on completely different tasks in another, without ever stopping an agent.
        </p>
      </div>
    </motion.div>
  );
}