import { motion } from "framer-motion";

export function HelpPage() {
  const steps = [
    { icon: "💬", title: "Start a chat", desc: "Type a message and press Enter, or pick one of the action cards on the empty chat screen." },
    { icon: "🧵", title: "Run multiple agents", desc: "Open several chat tabs at once — each tab is an independent agent with its own memory, so you can run parallel conversations without breaking each other." },
    { icon: "➕", title: "Use the tools menu", desc: "Click ＋ in the composer to add photos & files, enable Web search, switch on Deep research, or generate an image." },
    { icon: "📎", title: "Attach files", desc: "Upload PDF, TXT, CSV, JSON, MD, DOCX, XLSX or images — then ask questions about the content." },
    { icon: "🎙", title: "Voice input", desc: "Click the microphone (Chrome/Edge) to dictate instead of typing. Click again to stop." },
    { icon: "🔬", title: "Deep research", desc: "Enable Deep research from the ＋ menu — the agent searches multiple angles on the web and writes a full structured report with cited sources." },
    { icon: "🎨", title: "Image generation", desc: "Choose Create image, describe what you want, and the generated image appears right in the chat." },
    { icon: "🔑", title: "Bring your own API keys", desc: "Open Settings → API Keys to add free keys from Groq, Gemini or OpenRouter. Keys are stored only in your browser." },
    { icon: "⚙", title: "Tune your workspace", desc: "Settings lets you control temperature, response length, model, language and history sync." },
    { icon: "⧉", title: "Message actions", desc: "Hover any answer to copy it, give 👍/👎 feedback, or ⟳ regenerate it." },
  ];

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="info-hero">
        <h1>Help Center</h1>
        <p className="muted">Everything you need to get the most out of Strip AI.</p>
      </div>
      <div className="info-grid">
        {steps.map((s, i) => (
          <motion.div
            key={s.title}
            className="info-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
          >
            <span className="info-icon">{s.icon}</span>
            <div>
              <b>{s.title}</b>
              <p className="muted">{s.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
      <div className="info-note">
        <b>Tip:</b> start with a free <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Groq API key</a> and
        paste it in Settings → API Keys — the whole app then runs fully on your own key.
      </div>
    </motion.div>
  );
}

export function AboutPage() {
  const features = [
    "Multi-agent chat tabs with independent memory",
    "Multi-provider failover: Groq → OpenRouter → OpenAI → Gemini",
    "Bring your own API keys (Groq, Gemini, OpenRouter, OpenAI)",
    "Web search with cited sources",
    "Deep research reports from multiple search angles",
    "File & image understanding (PDF, DOCX, XLSX, CSV, images)",
    "AI image generation built in",
    "Voice input and structured teaching-style answers",
    "Per-user chat history & settings sync (SQLite backend)",
  ];
  const stack = ["React 18 + TypeScript + Vite", "Framer Motion", "FastAPI (Python)", "LangChain", "SQLite", "DuckDuckGo Search", "Pollinations Image API"];

  return (
    <motion.div className="page" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="info-hero">
        <span className="brand-badge big">AI¹</span>
        <h1>Strip AI</h1>
        <p className="muted">Version 1.1 · Your personal multi-agent AI workspace</p>
      </div>

      <div className="about-grid">
        <div className="about-card">
          <h3>What is Strip AI?</h3>
          <p className="muted">
            A hybrid Generative + Agentic AI assistant. It combines LLM chat, web research, document analysis
            and image generation in one clean workspace — with independent agents running side by side in tabs.
          </p>
        </div>

        <div className="about-card">
          <h3>Key Features</h3>
          <ul className="about-list">
            {features.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>

        <div className="about-card">
          <h3>Technology Stack</h3>
          <div className="stack-chips">
            {stack.map((s) => <span key={s} className="stack-chip">{s}</span>)}
          </div>
        </div>

        <div className="about-card">
          <h3>Contact</h3>
          <p className="muted">
            Project lead: <b>Khanish Erigidindla</b>
            <br />
            Support: <a href="mailto:support@stripai.com">support@stripai.com</a>
          </p>
        </div>
      </div>
    </motion.div>
  );
}
