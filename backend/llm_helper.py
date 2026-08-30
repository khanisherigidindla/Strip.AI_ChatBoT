import os
import sys
from dotenv import load_dotenv

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

# Load the .env file that lives inside the backend folder (never committed to git)
load_dotenv(os.path.join(BACKEND_DIR, ".env"))

from langchain_groq import ChatGroq
from langchain_core.messages import AIMessage

# Default model
DEFAULT_MODEL = "openai/gpt-oss-120b"

# ---------------------------------------------------------------------------
# Multi-provider failover: use EVERY key in .env. If a provider fails (bad
# key, rate limit, network), the next one is tried automatically in parallel
# order until one answers.
# ---------------------------------------------------------------------------

def _groq():
    key = os.getenv("GROQ_API_KEY")
    if not key or key.startswith("your_"):
        return None
    return lambda model, temperature, max_tokens: ChatGroq(
        groq_api_key=key, model_name=model, temperature=temperature, max_tokens=max_tokens
    )


def _openrouter():
    key = os.getenv("OPENROUTER_API_KEY")
    if not key or key.startswith("your_"):
        return None
    from langchain_openai import ChatOpenAI
    return lambda model, temperature, max_tokens: ChatOpenAI(
        api_key=key,
        base_url="https://openrouter.ai/api/v1",
        model=model if "/" in model else "openai/gpt-4o-mini",
        temperature=temperature,
        max_tokens=max_tokens,
    )


def _openai():
    key = os.getenv("OPENAI_API_KEY")
    if not key or key.startswith("your_"):
        return None
    from langchain_openai import ChatOpenAI
    return lambda model, temperature, max_tokens: ChatOpenAI(
        api_key=key,
        model="gpt-4o-mini",
        temperature=temperature,
        max_tokens=max_tokens,
    )


def _gemini():
    key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not key or key.startswith("your_"):
        return None
    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
        return lambda model, temperature, max_tokens: ChatGoogleGenerativeAI(
            google_api_key=key, model="gemini-1.5-flash",
            temperature=temperature, max_output_tokens=max_tokens,
        )
    except ImportError:
        return None


def _build_providers():
    """Return list of (name, builder) pairs for every provider whose key is set."""
    out = []
    for name, checker in [("groq", _groq), ("openrouter", _openrouter), ("openai", _openai), ("gemini", _gemini)]:
        try:
            builder = checker()
        except Exception:
            builder = None
        if builder is not None:
            out.append((name, builder))
    return out


PROVIDERS = _build_providers()


def get_llm(temperature=0.7, max_tokens=1024, model=DEFAULT_MODEL):
    """Get LLM instance with custom parameters (primary provider = Groq)."""
    return ChatGroq(
        groq_api_key=os.getenv("GROQ_API_KEY"),
        model_name=model,
        temperature=temperature,
        max_tokens=max_tokens
    )


# Default LLM instance (kept for backwards compatibility with post_generator etc.)
llm = get_llm() if os.getenv("GROQ_API_KEY") else None


def _apply_user_keys(keys):
    """Override provider env keys with user-supplied keys (from Settings)."""
    if not keys:
        return
    mapping = {
        "groq": "GROQ_API_KEY",
        "openrouter": "OPENROUTER_API_KEY",
        "openai": "OPENAI_API_KEY",
        "gemini": "GEMINI_API_KEY",
    }
    for k, env in mapping.items():
        v = keys.get(k)
        if v and str(v).strip():
            os.environ[env] = str(v).strip()


def invoke_with_failover(prompt, temperature=0.7, max_tokens=1024, model=DEFAULT_MODEL, keys=None):
    """Try every configured provider in order until one succeeds.

    `keys` is an optional dict of user-supplied API keys from the frontend,
    e.g. {"groq": "...", "gemini": "..."}; they take priority over .env keys.
    """
    _apply_user_keys(keys)
    errors = []
    for name, builder in _build_providers():
        try:
            client = builder(model, temperature, max_tokens)
            resp = client.invoke(prompt)
            return resp.content, name
        except Exception as e:
            errors.append(f"{name}: {e}")
    if not errors:
        raise RuntimeError("No API keys configured in backend/.env")
    raise RuntimeError("All providers failed: " + " | ".join(errors))


if __name__ == "__main__":
    response = llm.invoke("Two most important ingradient in samosa are ")
    print(response.content)