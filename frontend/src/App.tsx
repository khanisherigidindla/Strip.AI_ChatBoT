import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Sidebar, { type PageId } from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import SettingsPage from "./components/SettingsPage";
import AuthPage from "./components/AuthPage";
import Analytics from "./components/Analytics";
import HistoryPage from "./components/HistoryPage";
import FavoritesPage from "./components/FavoritesPage";
import FeaturesPage from "./components/FeaturesPage";
import Dashboard from "./components/Dashboard";
import { HelpPage, AboutPage } from "./components/InfoPages";
import { api, getToken, getUser, clearAuth } from "./lib/api";
import {
  loadSessions, saveSessions, loadSettings, saveSettings,
  uid, type Session, type Settings,
} from "./lib/store";

export default function App() {
  const [authed, setAuthed] = useState<boolean>(() => !!getToken());
  const [username, setUsername] = useState<string>(() => getUser() || "you");
  const [page, setPage] = useState<PageId>("dashboard");
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [sessions, setSessions] = useState<Session[]>(() => loadSessions());
  const [currentId, setCurrentId] = useState<string>(() => loadSessions()[0]?.id ?? "");
  const [filesUploaded, setFilesUploaded] = useState(0);
  const [openTabs, setOpenTabs] = useState<string[]>(() => {
    const first = loadSessions()[0]?.id;
    return first ? [first] : [];
  });
  const [splitView, setSplitView] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState("");

  // Quick actions from the Dashboard: open chat and run the prompt immediately
  useEffect(() => {
    const h = (e: Event) => {
      const prompt = (e as CustomEvent<string>).detail;
      if (!currentId || sessions.length === 0) {
        const s: Session = { id: uid(), title: prompt ? prompt.slice(0, 40) : "New conversation", messages: [], tag: "", updatedAt: Date.now() };
        setSessions((prev) => [s, ...prev]);
        setCurrentId(s.id);
        setOpenTabs((t) => (t.includes(s.id) ? t : [...t, s.id]));
      } else {
        setOpenTabs((t) => (t.includes(currentId) ? t : [...t, currentId]));
      }
      setPendingPrompt(prompt);
    };
    window.addEventListener("stripai-quick", h);
    return () => window.removeEventListener("stripai-quick", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId, sessions.length]);

  const persist = useCallback((next: Session[]) => {
    setSessions(next);
    if (settings.saveHistory) {
      saveSessions(next);
      api.pushSessions(next).catch(() => { /* offline — localStorage still saved */ });
    }
  }, [settings.saveHistory]);

  // Pull the user's saved chats + settings from the server after login
  useEffect(() => {
    if (!authed) return;
    (async () => {
      try {
        const remote = (await api.fetchSessions()) as Session[];
        if (remote.length > 0) {
          setSessions(remote);
          setCurrentId((cid) => (remote.some((s) => s.id === cid) ? cid : remote[0].id));
          setOpenTabs((t) => (t.length > 0 ? t : [remote[0].id]));
        }
        const rs = await api.fetchSettings();
        if (rs && Object.keys(rs).length > 0) {
          const merged = { ...loadSettings(), ...rs } as Settings;
          setSettings(merged);
          saveSettings(merged);
        }
      } catch { /* offline */ }
    })();
  }, [authed]);

  // Reopen a chat from the dashboard "resume" cards
  useEffect(() => {
    const h = (e: Event) => openTab((e as CustomEvent<string>).detail);
    window.addEventListener("stripai-open", h);
    return () => window.removeEventListener("stripai-open", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessions]);

  // Apply the chosen theme to the whole document
  useEffect(() => {
    document.body.dataset.theme = settings.theme;
  }, [settings.theme]);

  // create the first session on load
  useEffect(() => {
    if (sessions.length === 0) {
      const s: Session = { id: uid(), title: "New conversation", messages: [], tag: "", updatedAt: Date.now() };
      setSessions([s]);
      setCurrentId(s.id);
    } else if (!currentId) {
      setCurrentId(sessions[0].id);
    }
    setOpenTabs((t) => {
      if (t.length === 0) {
        const first = sessions[0]?.id ?? currentId;
        return first ? [first] : t;
      }
      if (currentId && !t.includes(currentId)) return [...t, currentId];
      return t;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // model picker from the chat header
  useEffect(() => {
    const h = (e: Event) =>
      setSettings((s) => {
        const next = { ...s, model: (e as CustomEvent<string>).detail };
        saveSettings(next);
        return next;
      });
    window.addEventListener("stripai-model", h);
    return () => window.removeEventListener("stripai-model", h);
  }, []);

  function newChat() {
    const s: Session = { id: uid(), title: "New conversation", messages: [], tag: "", updatedAt: Date.now() };
    persist([s, ...sessions]);
    setCurrentId(s.id);
    setOpenTabs((t) => (t.includes(s.id) ? t : [...t, s.id]));
    setPage("chat");
  }

  function openTab(id: string) {
    setCurrentId(id);
    setOpenTabs((t) => (t.includes(id) ? t : [...t, id]));
    setPage("chat");
  }

  function closeTab(id: string) {
    setOpenTabs((tabs) => {
      const rest = tabs.filter((t) => t !== id);
      if (id === currentId) {
        if (rest.length > 0) setCurrentId(rest[rest.length - 1]);
        else {
          const s: Session = { id: uid(), title: "New conversation", messages: [], tag: "", updatedAt: Date.now() };
          persist([...sessions.filter((x) => x.id !== id), s]);
          setCurrentId(s.id);
          return [s.id];
        }
      }
      return rest;
    });
  }

  function ensureFirstTab() {
    setOpenTabs((t) => {
      if (t.length === 0 && currentId) return [currentId];
      return t;
    });
  }

  function updateSession(next: Session) {
    persist(sessions.map((s) => (s.id === next.id ? next : s)));
  }

  function clearAll() {
    const s: Session = { id: uid(), title: "New conversation", messages: [], tag: "", updatedAt: Date.now() };
    persist([s]);
    setCurrentId(s.id);
    setOpenTabs([s.id]); // close all old tabs so the cleared state is actually visible
    setPage("dashboard");
  }

  async function logout() {
    try { await api.logout(); } catch { /* ignore */ }
    clearAuth();
    setAuthed(false);
  }

  const current = sessions.find((s) => s.id === currentId);
  const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);

  if (!authed) {
    return (
      <div className="app-dark">
        <AuthPage onAuthed={(u) => { setUsername(u); setAuthed(true); setPage("dashboard"); }} />
      </div>
    );
  }

  return (
    <div className="app-dark">
      <Sidebar
        page={page}
        username={username}
        onNavigate={(p) => setPage(p)}
        onNewChat={newChat}
        onLogout={logout}
      />

      <main className="workspace">
        <AnimatePresence mode="wait">
                                                  {(page === "chat" || page === "dashboard") && (
            <motion.div key="chat" className="fill" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <div className="page chat-page-wrapper">
                <div className="chat-tabs">
                  {/* multi-agent tab bar */}
                  <div className="tab-bar">
                    {openTabs.map((id) => {
                      const s = sessions.find((x) => x.id === id);
                      return (
                        <div
                          key={id}
                          className={`tab ${id === currentId ? "on" : ""}`}
                          onClick={() => setCurrentId(id)}
                          title={s?.title}
                        >
                          <span className="tab-dot" />
                          <span className="tab-title">{openTabs.length > 9 ? "" : s?.title || "New chat"}</span>
                          <button className="tab-close" title="Close tab" onClick={(e) => { e.stopPropagation(); closeTab(id); }}>✕</button>
                        </div>
                      );
                    })}
                    <button className="tab-new" title="New agent tab" onClick={newChat}>＋</button>
                    <button
                      className={`tab-new ${splitView ? "on" : ""}`}
                      title={splitView ? "Exit split screen" : "Split screen — show 2 chats side by side"}
                      onClick={() => {
                        // ensure there are at least 2 tabs open for split mode
                        if (!splitView && openTabs.length < 2) newChat();
                        setSplitView((v) => !v);
                      }}
                    >⧉</button>
                  </div>
                  {/* each open tab stays mounted so its agent keeps running independently */}
                  <div className={`chat-stack ${splitView ? "split" : ""}`}>
                    {openTabs.map((id) => {
                      const s = sessions.find((x) => x.id === id);
                      if (!s) return null;
                      return (
                        <ChatArea
                          key={id}
                          session={s}
                          pendingPrompt={id === currentId ? pendingPrompt : ""}
                          onPendingConsumed={() => setPendingPrompt("")}
                          settings={settings}
                          filesUploaded={filesUploaded}
                          active={splitView || id === currentId}
                          onSessionUpdate={updateSession}
                          onFilesUploaded={setFilesUploaded}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
          {/* The dashboard shows the full chat workspace directly */}
          {page === "dashboard" && null}
          {page === "settings" && (
            <SettingsPage
              key="settings"
              settings={settings}
              username={username}
              sessions={sessions}
              onChange={setSettings}
              onClearAll={clearAll}
              onLogout={logout}
            />
          )}
          {page === "analytics" && <Analytics key="analytics" sessions={sessions} />}
          {page === "history" && (
            <HistoryPage
              key="history"
              sessions={sorted}
              currentId={currentId}
              onOpen={(id) => openTab(id)}
              onDelete={(id) => {
                const rest = sessions.filter((s) => s.id !== id);
                if (rest.length === 0) {
                  const fresh: Session = { id: uid(), title: "New conversation", messages: [], tag: "", updatedAt: Date.now() };
                  persist([fresh]);
                  setCurrentId(fresh.id);
                } else {
                  persist(rest);
                  if (id === currentId) setCurrentId(rest[0].id);
                }
                setOpenTabs((t) => t.filter((x) => x !== id));
              }}
            />
          )}
          {page === "favorites" && (
            <FavoritesPage
              key="favorites"
              sessions={sessions}
              onOpen={(id) => openTab(id)}
              onUnstar={(sid, mid) => {
                const s = sessions.find((x) => x.id === sid);
                if (s) updateSession({ ...s, messages: s.messages.map((m) => (m.id === mid ? { ...m, liked: 0 } : m)) });
              }}
            />
          )}
          {page === "features" && <FeaturesPage key="features" />}
          {page === "help" && <HelpPage key="help" />}
          {page === "about" && <AboutPage key="about" />}
        </AnimatePresence>
      </main>
    </div>
  );
}
