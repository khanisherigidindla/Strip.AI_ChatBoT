"""SQLite persistence for users, auth tokens, chat sessions and settings."""
import json
import os
import sqlite3
import uuid
import hashlib
from datetime import datetime

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BACKEND_DIR, "strip_ai.db")

_conn: sqlite3.Connection | None = None


def db() -> sqlite3.Connection:
    global _conn
    if _conn is None:
        _conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        _conn.execute("PRAGMA journal_mode=WAL")
        _init(_conn)
    return _conn


def _init(c: sqlite3.Connection):
    c.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            name TEXT DEFAULT '',
            email TEXT DEFAULT '',
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS tokens (
            token TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS user_sessions (
            user_id TEXT PRIMARY KEY,
            sessions TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS user_settings (
            user_id TEXT PRIMARY KEY,
            settings TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        """
    )
    c.commit()
    # Migration: add the `name` column for existing databases
    cols = [r[1] for r in c.execute("PRAGMA table_info(users)").fetchall()]
    if "name" not in cols:
        c.execute("ALTER TABLE users ADD COLUMN name TEXT DEFAULT ''")
        c.commit()


def _hash(password: str) -> str:
    return hashlib.sha256(("strip-ai::" + password).encode()).hexdigest()


def register(name: str, username: str, password: str) -> dict:
    if len(username) < 3:
        return {"ok": False, "error": "Username must be at least 3 characters."}
    if len(password) < 4:
        return {"ok": False, "error": "Password must be at least 4 characters."}
    try:
        uid = str(uuid.uuid4())
        db().execute(
            "INSERT INTO users (id, username, password_hash, name, email, created_at) VALUES (?,?,?,?,?,?)",
            (uid, username.strip().lower(), _hash(password), name.strip(), "", datetime.utcnow().isoformat()),
        )
        db().commit()
        return {"ok": True, "user_id": uid}
    except sqlite3.IntegrityError:
        return {"ok": False, "error": "Username already taken. Try another."}


def login(username: str, password: str) -> dict:
    row = db().execute(
        "SELECT id, password_hash, name FROM users WHERE username = ?", (username.strip().lower(),)
    ).fetchone()
    if not row or row[1] != _hash(password):
        return {"ok": False, "error": "Invalid username or password."}
    token = str(uuid.uuid4())
    db().execute(
        "INSERT INTO tokens (token, user_id, created_at) VALUES (?,?,?)",
        (token, row[0], datetime.utcnow().isoformat()),
    )
    db().commit()
    return {"ok": True, "token": token, "user_id": row[0], "username": username.strip().lower(), "name": row[2] or ""}


def user_for_token(token: str) -> str | None:
    if not token:
        return None
    row = db().execute("SELECT user_id FROM tokens WHERE token = ?", (token,)).fetchone()
    return row[0] if row else None


def get_sessions(user_id: str):
    row = db().execute("SELECT sessions FROM user_sessions WHERE user_id = ?", (user_id,)).fetchone()
    return json.loads(row[0]) if row else []


def save_sessions(user_id: str, sessions):
    db().execute(
        "INSERT INTO user_sessions (user_id, sessions, updated_at) VALUES (?,?,?) "
        "ON CONFLICT(user_id) DO UPDATE SET sessions = excluded.sessions, updated_at = excluded.updated_at",
        (user_id, json.dumps(sessions), datetime.utcnow().isoformat()),
    )
    db().commit()


def get_settings(user_id: str):
    row = db().execute("SELECT settings FROM user_settings WHERE user_id = ?", (user_id,)).fetchone()
    return json.loads(row[0]) if row else {}


def save_settings(user_id: str, settings):
    db().execute(
        "INSERT INTO user_settings (user_id, settings, updated_at) VALUES (?,?,?) "
        "ON CONFLICT(user_id) DO UPDATE SET settings = excluded.settings, updated_at = excluded.updated_at",
        (user_id, json.dumps(settings), datetime.utcnow().isoformat()),
    )
    db().commit()
