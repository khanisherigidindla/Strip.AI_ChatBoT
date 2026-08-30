"""FastAPI gateway that exposes the Strip AI backend to the web frontend."""
import base64
import os
import sys
import time
from datetime import datetime

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from fastapi import FastAPI, Header, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import database as store
from llm_helper import get_llm, invoke_with_failover
from post_generator import generate_post
from response_style import RESPONSE_STYLE_PROMPT

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXT = {".pdf", ".txt", ".csv", ".json", ".md", ".docx", ".xlsx", ".png", ".jpg", ".jpeg", ".webp"}

app = FastAPI(title="Strip AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str
    temperature: float = 0.7
    max_tokens: int = 1024
    model: str = "openai/gpt-oss-120b"
    session_id: str = "default"
    web_search: bool = False
    deep_research: bool = False
    api_keys: dict = {}
    custom_instructions: str = ""


class RegisterRequest(BaseModel):
    name: str = ""
    username: str
    password: str


class LoginRequest(BaseModel):
    username: str
    password: str


class SessionsPayload(BaseModel):
    sessions: list


class SettingsPayload(BaseModel):
    settings: dict


class PostRequest(BaseModel):
    tag: str = "Motivation"
    length: str = "Medium"
    language: str = "English"
    format_type: str = "Normal"


# In-memory multi-agent chat sessions (one independent agent history per id)
CHAT_SESSIONS: dict = {}


@app.get("/api/health")
def health():
    return {"status": "ok", "time": datetime.utcnow().isoformat()}


# ---------------- Auth ----------------

@app.post("/api/register")
def register(req: RegisterRequest):
    return store.register(req.name, req.username, req.password)


@app.post("/api/login")
def login(req: LoginRequest):
    return store.login(req.username, req.password)


@app.post("/api/logout")
def logout(authorization: str = Header(default="")):
    token = authorization.replace("Bearer ", "")
    store.db().execute("DELETE FROM tokens WHERE token = ?", (token,))
    store.db().commit()
    return {"ok": True}


# ---------------- Per-user sync (resume work + history) ----------------

@app.get("/api/sessions")
def get_sessions(authorization: str = Header(default="")):
    uid = store.user_for_token(authorization.replace("Bearer ", ""))
    if not uid:
        return {"error": "unauthorized", "sessions": []}
    return {"sessions": store.get_sessions(uid)}


@app.post("/api/sessions")
def save_sessions(payload: SessionsPayload, authorization: str = Header(default="")):
    uid = store.user_for_token(authorization.replace("Bearer ", ""))
    if not uid:
        return {"error": "unauthorized"}
    store.save_sessions(uid, payload.sessions)
    return {"ok": True, "count": len(payload.sessions)}


@app.get("/api/settings")
def get_settings(authorization: str = Header(default="")):
    uid = store.user_for_token(authorization.replace("Bearer ", ""))
    if not uid:
        return {"error": "unauthorized", "settings": {}}
    return {"settings": store.get_settings(uid)}


@app.post("/api/settings")
def save_settings(payload: SettingsPayload, authorization: str = Header(default="")):
    uid = store.user_for_token(authorization.replace("Bearer ", ""))
    if not uid:
        return {"error": "unauthorized"}
    store.save_settings(uid, payload.settings)
    return {"ok": True}


# Simple rate limiting: 20 messages / minute
_RATE: dict = {}


def rate_ok(ip: str) -> bool:
    now = time.time()
    hits = [t for t in _RATE.get(ip, []) if now - t < 60]
    if len(hits) >= 20:
        _RATE[ip] = hits
        return False
    hits.append(now)
    _RATE[ip] = hits
    return True


def _web_search_results(query: str, max_results: int = 5):
    """DuckDuckGo search; returns (context_text, sources_list)."""
    try:
        from duckduckgo_search import DDGS
        with DDGS() as ddgs:
            hits = list(ddgs.text(query, max_results=max_results))
        context = "\n\n".join(f"[{i+1}] {h['title']}\n{h['body']}\nURL: {h['href']}" for i, h in enumerate(hits))
        sources = [{"title": h["title"], "url": h["href"]} for h in hits]
        return context, sources
    except Exception:
        return "", []


@app.post("/api/chat")
def chat(req: ChatRequest):
    if not req.message.strip():
        return {"reply": "Please type a message first.", "sources": []}
    if not rate_ok("local"):
        return {"reply": "⚠ You're sending messages too fast. Please wait a moment and try again.", "sources": []}
    try:
        history = CHAT_SESSIONS.setdefault(req.session_id, [])
        context_part = ""
        sources: list = []

        def _search(query: str, n: int = 5):
            return _web_search_results(query, n)

        if req.web_search or req.deep_research:
            if req.deep_research:
                # Deep research: search multiple angles, then synthesize a report.
                facets = [
                    req.message,
                    f"{req.message} — latest developments 2025 2026",
                    f"{req.message} — advantages and disadvantages",
                    f"{req.message} — expert analysis and real-world examples",
                ]
                chunks, sources = [], []
                for i, q in enumerate(facets):
                    ctx, src = _search(q, 5)
                    if ctx:
                        chunks.append(f"### Search angle {i+1}: {q}\n{ctx}")
                        for s in src:
                            s = dict(s); s["url"] = s.get("url", "")
                            if s not in sources:
                                sources.append(s)
                if chunks:
                    context_part = (
                        "DEEP RESEARCH MODE. Below are web search results gathered from multiple "
                        "angles about the user's question. Write a detailed, well-structured research "
                        "report with sections (Overview, Key Findings, Analysis, Pros & Cons, "
                        "Conclusion) and cite sources as [1], [2] ... where relevant.\n\n"
                        + "\n\n".join(chunks) + "\n\n"
                    )
            else:
                ctx, src = _search(req.message)
                if ctx:
                    context_part = (
                        "Web search results (use them and cite [1], [2] ... where relevant):\n"
                        + ctx + "\n\n"
                    )
                    sources = src

        instr = f"Follow these user instructions for every answer: {req.custom_instructions}\n\n" if req.custom_instructions else ""
        convo = ""
        if history:
            convo = (
                "Previous conversation:\n"
                + "\n".join(f"{'User' if m['role'] == 'user' else 'Assistant'}: {m['content']}" for m in history[-10:])
                + "\n\n"
            )

        prompt = (
            RESPONSE_STYLE_PROMPT
            + "\n\n---\n\n"
            + f"{instr}{convo}{context_part}User: {req.message}"
        )
        reply, _ = invoke_with_failover(
            prompt, req.temperature, req.max_tokens, req.model, keys=req.api_keys or None
        )
        history.append({"role": "user", "content": req.message})
        history.append({"role": "assistant", "content": reply})
        return {"reply": reply, "session_id": req.session_id, "sources": sources}
    except Exception as e:
        return {"reply": f"⚠ Something went wrong. Please try again. ({type(e).__name__})", "sources": []}


class ImageRequest(BaseModel):
    prompt: str
    size: str = "1024x1024"


@app.post("/api/image")
def image(req: ImageRequest):
    """Generate an image via the free Pollinations API (no key required)."""
    from urllib.parse import quote
    if not req.prompt.strip():
        return {"error": "Please describe the image first."}
    w, h = (req.size.split("x") + ["1024", "1024"])[:2]
    url = (
        "https://image.pollinations.ai/prompt/" + quote(req.prompt.strip())
        + f"?width={w}&height={h}&nologo=true&seed={int(time.time())}"
    )
    return {"url": url, "prompt": req.prompt.strip()}


# ---------------- Password / account management ----------------

class ResetRequest(BaseModel):
    username: str
    email: str
    new_password: str


class PasswordChange(BaseModel):
    old_password: str
    new_password: str


@app.post("/api/reset-password")
def reset_password(req: ResetRequest):
    row = store.db().execute(
        "SELECT id FROM users WHERE username = ? AND email = ?", (req.username.strip().lower(), req.email.strip())
    ).fetchone()
    if not row:
        return {"ok": False, "error": "Username and email do not match any account."}
    if len(req.new_password) < 4:
        return {"ok": False, "error": "New password must be at least 4 characters."}
    store.db().execute("UPDATE users SET password_hash = ? WHERE id = ?", (store._hash(req.new_password), row[0]))
    store.db().commit()
    return {"ok": True}


@app.post("/api/change-password")
def change_password(payload: PasswordChange, authorization: str = Header(default="")):
    uid = store.user_for_token(authorization.replace("Bearer ", ""))
    if not uid:
        return {"ok": False, "error": "Session expired. Please log in again."}
    row = store.db().execute("SELECT password_hash FROM users WHERE id = ?", (uid,)).fetchone()
    if not row or row[0] != store._hash(payload.old_password):
        return {"ok": False, "error": "Current password is incorrect."}
    if len(payload.new_password) < 4:
        return {"ok": False, "error": "New password must be at least 4 characters."}
    store.db().execute("UPDATE users SET password_hash = ? WHERE id = ?", (store._hash(payload.new_password), uid))
    store.db().commit()
    return {"ok": True}


@app.post("/api/delete-account")
def delete_account(authorization: str = Header(default="")):
    uid = store.user_for_token(authorization.replace("Bearer ", ""))
    if not uid:
        return {"ok": False, "error": "Session expired. Please log in again."}
    for table in ("users", "tokens", "user_sessions", "user_settings"):
        col = "id" if table in ("users",) else ("user_id" if table != "tokens" else "user_id")
        store.db().execute(f"DELETE FROM {table} WHERE {col} = ?", (uid,))
    store.db().commit()
    return {"ok": True}


@app.delete("/api/chat/{session_id}")
def clear_session(session_id: str):
    CHAT_SESSIONS.pop(session_id, None)
    return {"status": "cleared", "session_id": session_id}


def _apply_user_keys(keys: dict | None):
    """Override provider env keys with user-supplied keys (from Settings)."""
    from llm_helper import _apply_user_keys as _apply
    _apply(keys)


@app.post("/api/upload")
async def upload(
    file: UploadFile,
    api_keys: str = Form(""),
):
    """Extract text from an uploaded document (PDF, DOCX, XLSX, TXT, CSV, JSON, MD) or analyse an image."""
    import json as _json
    import io
    try:
        _apply_user_keys(_json.loads(api_keys) if api_keys else None)
    except Exception:
        pass
    data = await file.read()
    name = file.filename or "file"
    ext = os.path.splitext(name)[1].lower()

    if ext not in ALLOWED_EXT:
        return {"error": f"Unsupported file type '{ext or name}'. Allowed: PDF, DOCX, XLSX, TXT, CSV, JSON, MD, PNG, JPG."}
    if len(data) > MAX_UPLOAD_BYTES:
        return {"error": "File is too large. Maximum size is 10 MB."}

    try:
        if ext == ".pdf":
            text = ""
            try:
                from PyPDF2 import PdfReader
                reader = PdfReader(io.BytesIO(data))
                for page in reader.pages:
                    text += page.extract_text() or ""
            except Exception:
                return {"error": "Could not parse this PDF."}
        elif ext == ".docx":
            try:
                import docx
                d = docx.Document(io.BytesIO(data))
                text = "\n".join(p.text for p in d.paragraphs)
                for table in d.tables:
                    for row in table.rows:
                        text += "\n" + " | ".join(c.text for c in row.cells)
            except Exception:
                return {"error": "Could not parse this DOCX file."}
        elif ext == ".xlsx":
            try:
                from openpyxl import load_workbook
                wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
                rows = []
                for ws in wb.worksheets:
                    rows.append(f"[Sheet: {ws.title}]")
                    for row in ws.iter_rows(values_only=True):
                        if any(v is not None for v in row):
                            rows.append(" | ".join("" if v is None else str(v) for v in row))
                text = "\n".join(rows)
            except Exception:
                return {"error": "Could not parse this XLSX file."}
        elif ext in {".png", ".jpg", ".jpeg", ".webp"}:
            # Vision request payload: Gemini handles image understanding
            answer = _describe_image(data, ext)
            return {"filename": name, "chars": len(answer), "text": answer, "image": True}
        else:
            text = data.decode("utf-8", errors="ignore")
        return {"filename": name, "chars": len(text), "text": text[:12000]}
    except Exception as e:
        return {"error": f"Upload failed: {type(e).__name__}"}


def _describe_image(data: bytes, ext: str) -> str:
    """Use Gemini vision (if key configured) to describe/analyse the image."""
    key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not key or key.startswith("your_"):
        return ("Image received, but image understanding needs a GEMINI_API_KEY in backend/.env. "
                "Add the key and re-upload to get analysis of this image.")
    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
        from langchain_core.messages import HumanMessage
        mime = "image/png" if ext == ".png" else ("image/webp" if ext == ".webp" else "image/jpeg")
        b64 = base64.b64encode(data).decode()
        vision = ChatGoogleGenerativeAI(google_api_key=key, model="gemini-1.5-flash", max_output_tokens=1024)
        msg = HumanMessage(content=[
            {"type": "text", "text": "Describe and analyse this image in detail: extract any visible text, explain diagrams, and point out notable issues."},
            {"type": "image_url", "image_url": f"data:{mime};base64,{b64}"},
        ])
        return vision.invoke([msg]).content
    except Exception as e:
        return f"Image analysis failed: {type(e).__name__}. Please try again."


@app.post("/api/post")
def post(req: PostRequest):
    try:
        content = generate_post(req.length, req.language, req.tag, req.format_type)
        return {"post": content}
    except Exception as e:
        return {"post": f"Error: {e}"}
