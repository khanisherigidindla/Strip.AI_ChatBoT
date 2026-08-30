import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { api, MODELS } from "../lib/api";
import { nowTime, uid, type Msg, type Session, type Settings } from "../lib/store";

import { CHAT_ACTIONS as ACTIONS } from "../lib/store";

interface Props {
  session: Session;
  settings: Settings;
  filesUploaded: number;
  active: boolean;
  pendingPrompt?: string;
  onPendingConsumed?: () => void;
  onSessionUpdate: (s: Session) => void;
  onFilesUploaded: (n: number) => void;
}

export default function ChatArea({ session, settings, filesUploaded, active, pendingPrompt = "", onPendingConsumed, onSessionUpdate, onFilesUploaded }: Props) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [attachment, setAttachment] = useState<{ name: string; text: string; size: string } | null>(null);
  const [listening, setListening] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [webSearch, setWebSearch] = useState(false);
  const [deepResearch, setDeepResearch] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recogRef = useRef<any>(null);
  const activeRef = useRef(false);
  const finalRef = useRef("");
  const startedAt = useRef(0);
  const timerRef = useRef<number | null>(null);
  const MAX_VOICE_MS = 5 * 60 * 1000; // 5 minutes

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [session.messages, busy]);

  // Run a prompt that arrived from a Dashboard quick action
  useEffect(() => {
    if (pendingPrompt && !busy) {
      send(pendingPrompt, null);
      onPendingConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  function patchSession(mut: () => Session) {
    onSessionUpdate(mut());
  }

  async function send(text: string, attach?: { name: string; text: string; size: string } | null) {
    const content = text.trim();
    if ((!content && !attach) || busy) return;
    const userMsg: Msg = {
      id: nowTime() + uid(), role: "user",
      content: content || (attach ? `Summarize the uploaded file "${attach.name}" for me.` : ""),
      time: nowTime(),
      attachment: attach ? { name: attach.name, size: attach.size } : undefined,
    };
    let prompt = content;
    if (attach) {
      prompt = `${content || "Summarize the uploaded file for me."}\n\nAttached file "${attach.name}" content:\n${attach.text}`;
    }
    setInput("");
    setAttachment(null);
    setBusy(true);
    const withUser: Session = {
      ...session,
      title: session.messages.length === 0 ? (content || `Chat about ${attach?.name}`) : session.title,
      messages: [...session.messages, userMsg],
      updatedAt: Date.now(),
    };
    onSessionUpdate(withUser);
    try {
      const data = await api.chat(prompt, settings.temperature, settings.maxTokens, settings.model, session.id, {
        webSearch,
        deepResearch,
      });
      const reply: Msg = { id: nowTime() + uid(), role: "assistant", content: data.reply, time: nowTime(), liked: 0 };
      onSessionUpdate({ ...withUser, messages: [...withUser.messages, reply], updatedAt: Date.now() });
    } catch {
      const reply: Msg = { id: nowTime() + uid(), role: "assistant", content: "⚠ Backend unreachable — start the FastAPI server on port 8000.", time: nowTime(), liked: 0 };
      onSessionUpdate({ ...withUser, messages: [...withUser.messages, reply], updatedAt: Date.now() });
    } finally {
      setBusy(false);
    }
  }

  async function regenerate(msg: Msg) {
    const idx = session.messages.findIndex((m) => m.id === msg.id);
    const lastUser = [...session.messages.slice(0, idx)].reverse().find((m) => m.role === "user");
    if (!lastUser || busy) return;
    const trimmed = session.messages.slice(0, idx);
    patchSession(() => ({ ...session, messages: trimmed, updatedAt: Date.now() }));
    setBusy(true);
    try {
      const data = await api.chat(lastUser.content, settings.temperature, settings.maxTokens, settings.model);
      onSessionUpdate({
        ...session,
        messages: [...trimmed, { ...msg, id: nowTime() + uid(), content: data.reply, time: nowTime(), liked: 0 }],
        updatedAt: Date.now(),
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleFile(file: File) {
    setBusy(true);
    try {
      const up = await api.upload(file);
      if (up.error) {
        window.alert(up.error);
      } else {
        setAttachment({ name: up.filename, text: up.text, size: `${(up.chars / 1024).toFixed(1)} KB` });
        onFilesUploaded(filesUploaded + 1);
      }
    } catch {
      window.alert("Upload failed — is the backend running?");
    } finally {
      setBusy(false);
    }
  }

  function toggleLike(msgId: string, val: 1 | -1) {
    patchSession(() => ({
      ...session,
      messages: session.messages.map((x) => (x.id === msgId ? { ...x, liked: x.liked === val ? 0 : val } : x)),
    }));
  }

  async function generateImage() {
    const prompt = (input.trim() || window.prompt("Describe the image to generate:"))?.trim();
    if (!prompt || imgBusy) return;
    setToolsOpen(false);
    setInput("");
    const userMsg: Msg = { id: nowTime() + uid(), role: "user", content: `🎨 Generate image: ${prompt}`, time: nowTime() };
    const withUser: Session = {
      ...session,
      title: session.messages.length === 0 ? `Image: ${prompt.slice(0, 40)}` : session.title,
      messages: [...session.messages, userMsg],
      updatedAt: Date.now(),
    };
    onSessionUpdate(withUser);
    setImgBusy(true);
    try {
      const res = await api.generateImage(prompt);
      const reply: Msg = res.url
        ? { id: nowTime() + uid(), role: "assistant", content: `Generated image for: "${prompt}"`, time: nowTime(), image: res.url }
        : { id: nowTime() + uid(), role: "assistant", content: res.error || "Image generation failed.", time: nowTime() };
      onSessionUpdate({ ...withUser, messages: [...withUser.messages, reply], updatedAt: Date.now() });
    } catch {
      const reply: Msg = { id: nowTime() + uid(), role: "assistant", content: "⚠ Image generation failed — is the backend running?", time: nowTime() };
      onSessionUpdate({ ...withUser, messages: [...withUser.messages, reply], updatedAt: Date.now() });
    } finally {
      setImgBusy(false);
    }
  }

  function stopVoice(cancel = false) {
    activeRef.current = false;
    try { recogRef.current?.stop(); } catch { /* ignore */ }
    recogRef.current = null;
    setListening(false);
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
    if (cancel) {
      finalRef.current = "";
      setVoiceText("");
    } else {
      const text = finalRef.current.trim();
      if (text) setInput((v) => (v ? v + " " + text : text));
    }
    finalRef.current = "";
    setVoiceText("");
  }

  function voiceInput() {
    type SR = any;
    const w = window as unknown as { SpeechRecognition?: SR; webkitSpeechRecognition?: SR };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      window.alert("Voice input needs Chrome or Edge.");
      return;
    }
    if (listening) { stopVoice(false); return; }

    activeRef.current = true;
    finalRef.current = "";
    setVoiceText("");
    setVoiceSeconds(0);
    setListening(true);
    startedAt.current = Date.now();
    timerRef.current = window.setInterval(() => {
      const secs = Math.floor((Date.now() - startedAt.current) / 1000);
      setVoiceSeconds(secs);
      if (Date.now() - startedAt.current >= MAX_VOICE_MS) stopVoice(false); // auto-stop at 5 min
    }, 1000);

    const rec = new Ctor();
    rec.continuous = true;        // keep listening — no stop after each pause
    rec.interimResults = true;    // live preview while speaking
    rec.lang = "en-US";

    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalRef.current += " " + t;
        else interim += t;
      }
      setVoiceText((finalRef.current + " " + interim).trim());
    };

    rec.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        window.alert("Microphone permission denied. Allow mic access in your browser and try again.");
        stopVoice(true);
      }
      // "no-speech" etc. — keep listening; onend restarts
    };

    rec.onend = () => {
      // Chrome stops recognition after silence — restart while the session is active
      if (activeRef.current && Date.now() - startedAt.current < MAX_VOICE_MS) {
        try { rec.start(); } catch { /* already started */ }
      } else if (activeRef.current) {
        stopVoice(false);
      }
    };

    try { rec.start(); } catch { /* ignore */ }
    recogRef.current = rec;
  }

  const empty = session.messages.length === 0;

  return (
    <div className={`chat-area ${active ? "" : "hidden-tab"}`}>
      <div className="chat-col">
      <header className="chat-header">
        <div className="model-select">
          <button className="model-btn" onClick={() => setModelOpen((o) => !o)}>
            Model: {MODELS.find((m) => m.id === settings.model)?.label ?? settings.model} <span>⌄</span>
          </button>
          <AnimatePresence>
            {modelOpen && (
              <motion.div className="model-menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                {MODELS.map((m) => (
                  <button
                    key={m.id}
                    className={m.id === settings.model ? "on" : ""}
                    onClick={() => { setModelOpen(false); window.dispatchEvent(new CustomEvent("stripai-model", { detail: m.id })); }}
                  >
                    {m.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="header-tools">
          <button className="tool-ico" title="Copy conversation" onClick={() => {
            const text = session.messages.map((m) => `${m.role === "user" ? "You" : "AI"}: ${m.content}`).join("\n\n");
            navigator.clipboard?.writeText(text);
          }}>⤴</button>
          <button className="share-btn" title="Copy conversation to share" onClick={() => {
            const text = session.messages.map((m) => `${m.role === "user" ? "You" : "AI"}: ${m.content}`).join("\n\n");
            navigator.clipboard?.writeText(text || "Empty conversation");
          }}>⑂ Share</button>
        </div>
      </header>


      <div className="chat-scroll" ref={scroller}>
        {empty && (
          <div className="chat-greet">
            <h1>👋 Hi, Khanish!</h1>
            <p>How can I help you today?</p>
            <div className="action-cards">
              {ACTIONS.map((a, i) => (
                <motion.button
                  key={a.title}
                  className={`action-card ac${i}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ y: -3 }}
                  onClick={() => (a.fileOnly ? fileRef.current?.click() : send(a.prompt, null))}
                >
                  <span className="ac-icon">{a.icon}</span>
                  <span className="ac-copy">
                    <b>{a.title}</b>
                    <i>{a.sub}</i>
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {session.messages.map((m) => (
          <motion.div key={m.id} className={`msg-row ${m.role}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            {m.role === "assistant" && <span className="msg-avatar">AI¹</span>}
            <div className={`bubble ${m.role}`}>
              {m.attachment && (
                <div className="attach-chip">📄 {m.attachment.name} <i>{m.attachment.size}</i></div>
              )}
              {m.image && (
                <img className="msg-image" src={m.image} alt={m.content} loading="lazy" />
              )}
              <div className="bubble-text">{m.content}</div>
              {m.role === "assistant" && (
                <div className="bubble-actions">
                  <button title="Copy" onClick={() => navigator.clipboard?.writeText(m.content)}>⧉</button>
                  <button className={m.liked === 1 ? "on" : ""} title="Good response" onClick={() => toggleLike(m.id, 1)}>👍</button>
                  <button className={m.liked === -1 ? "on" : ""} title="Bad response" onClick={() => toggleLike(m.id, -1)}>👎</button>
                  <button title="Regenerate" onClick={() => regenerate(m)}>⟳</button>
                </div>
              )}
            </div>
            <span className="msg-time">{m.time}</span>
          </motion.div>
        ))}

        {busy && (
          <div className="msg-row assistant">
            <span className="msg-avatar">AI¹</span>
            <div className="bubble assistant typing">
              <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2 }}>thinking…</motion.span>
            </div>
          </div>
        )}
      </div>

      {attachment && (
        <div className="pending-attach">
          📄 <b>{attachment.name}</b> <i>{attachment.size}</i>
          <button onClick={() => setAttachment(null)}>✕</button>
        </div>
      )}
      {(webSearch || deepResearch) && (
        <div className="mode-chips">
          {webSearch && <span className="mode-chip" onClick={() => setWebSearch(false)}>🌐 Web search ✕</span>}
          {deepResearch && <span className="mode-chip deep" onClick={() => setDeepResearch(false)}>🔬 Deep research ✕</span>}
        </div>
      )}

      <footer className="composer">
        {listening ? (
          <div className="voice-bar">
            <div className="voice-wave" aria-hidden="true">
              {Array.from({ length: 18 }).map((_, i) => (
                <span key={i} style={{ animationDelay: `${i * 0.09}s` }} />
              ))}
            </div>
            <div className="voice-live">
              <span className="voice-rec-dot" />
              <b>REC {String(Math.floor(voiceSeconds / 60)).padStart(2, "0")}:{String(voiceSeconds % 60).padStart(2, "0")}</b>
              <p>{voiceText || "Listening… speak now"}</p>
            </div>
            <div className="voice-actions">
              <button className="voice-cancel" title="Cancel recording" onClick={() => stopVoice(true)}>✕</button>
              <button className="voice-send" title="Use this text" onClick={() => stopVoice(false)}>➤</button>
            </div>
          </div>
        ) : (
        <div className="composer-bar">
          <div className="tools-wrap">
            <button className={`composer-ico ${toolsOpen ? "on" : ""}`} onClick={() => setToolsOpen((o) => !o)} title="Tools">＋</button>
            <AnimatePresence>
              {toolsOpen && (
                <motion.div className="tools-menu" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
                  <button className="tool-row" onClick={() => { setToolsOpen(false); fileRef.current?.click(); }}>
                    <span className="tr-icon">📎</span>
                    <span className="tr-copy"><b>Add photos & files</b><i>Upload from computer</i></span>
                  </button>
                  <button className={`tool-row ${webSearch ? "active" : ""}`} onClick={() => { setWebSearch((v) => !v); setDeepResearch(false); }}>
                    <span className="tr-icon">🌐</span>
                    <span className="tr-copy"><b>Web search</b><i>{webSearch ? "Enabled for next message" : "Find real-time news and info"}</i></span>
                  </button>
                  <button className={`tool-row ${deepResearch ? "active" : ""}`} onClick={() => { setDeepResearch((v) => !v); setWebSearch(false); }}>
                    <span className="tr-icon">🔬</span>
                    <span className="tr-copy"><b>Deep research</b><i>{deepResearch ? "Enabled for next message" : "Get a detailed report"}</i></span>
                  </button>
                  <button className="tool-row" onClick={generateImage}>
                    <span className="tr-icon">🎨</span>
                    <span className="tr-copy"><b>Create image</b><i>Visualize anything</i></span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <textarea
            rows={1}
            placeholder={deepResearch ? "Deep research: ask a question to research..." : webSearch ? "Web search: type your question..." : "Type your message here... (Enter to send)"}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input, attachment);
              }
            }}
          />
          <button
            className={`composer-ico ${listening ? "rec" : ""}`}
            onClick={voiceInput}
            title={listening ? "Stop listening" : "Voice input"}
          >
            {listening ? "⏹" : "🎙"}
          </button>
          <motion.button className="send-btn" whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }} onClick={() => send(input, attachment)} disabled={busy} title="Send">
            ➤
          </motion.button>
        </div>
        )}
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.txt,.csv,.json,.md,.docx,.xlsx,.png,.jpg,.jpeg,.webp"
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = "";
          }}
        />
      </footer>
      </div>
    </div>
  );
}

