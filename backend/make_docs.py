# Generates Documentation.pdf for the Strip AI project using reportlab.
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib import colors

import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Documentation.pdf")

styles = getSampleStyleSheet()
title_s = ParagraphStyle("T", parent=styles["Title"], fontSize=26, spaceAfter=6)
sub_s = ParagraphStyle("S", parent=styles["Normal"], alignment=TA_CENTER, textColor=colors.grey, fontSize=11)
h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=16, textColor=colors.HexColor("#1a237e"), spaceBefore=14)
h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=13, spaceBefore=8)
body = ParagraphStyle("B", parent=styles["BodyText"], fontSize=10.5, leading=15)
bullet = ParagraphStyle("L", parent=body, leftIndent=14, bulletIndent=4)

def li(text): return Paragraph(text, bullet, bulletText="-")

doc = SimpleDocTemplate(OUT, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
story = []

story.append(Paragraph("Strip AI - Generative AI Chat Assistant", title_s))
story.append(Paragraph("Project Documentation & Business Requirements Document (BRD)", sub_s))
story.append(Spacer(1, 18))

story.append(Paragraph("1. Tech Stack", h1))
t = Table([
    ["Layer", "Technology"],
    ["Frontend / UI", "React 18 + TypeScript + Vite SPA (replaced Streamlit): light lavender dashboard UI with top nav pill bar, icon side rail, animated cards"],
    ["Frontend Animation", "framer-motion (page transitions, layout animations, spring charts) + GSAP available for intro effects"],
    ["3D / Visuals", "Three.js via @react-three/fiber and @react-three/drei - 3D hero sculpture, stacked AI-model cards"],
    ["API Gateway", "FastAPI + Uvicorn (backend/api.py) exposing /api/health, /api/chat, /api/post with CORS; Vite dev proxy forwards /api to port 8000"],
    ["Backend / Logic", "Python 3.12, LangChain chains (prompt templates + JSON output parser)"],
    ["LLM Provider", "Groq API (openai/gpt-oss-120b primary, Llama 3.3 70B also supported) via langchain_groq.ChatGroq"],
    ["Optional LLMs", "Google Gemini and OpenAI keys supported as backups; OpenRouter also configured"],
    ["Image Generation", "Pollinations.ai free image API (no key needed)"],
    ["Data Handling", "pandas, JSON few-shot dataset of LinkedIn posts"],
    ["Config / Secrets", "python-dotenv (.env file in backend/, kept out of version control)"],
    ["File Parsing", "PyPDF2 (PDF uploads), txt/json/csv support in chat"],
], colWidths=[4.5*cm, 11.5*cm])
t.setStyle(TableStyle([("GRID",(0,0),(-1,-1),0.5,colors.grey), ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#e8eaf6")), ("FONTSIZE",(0,0),(-1,-1),9.5)]))
story.append(t)

story.append(Paragraph("Model Used", h2))
story.append(Paragraph("The main model is <b>openai/gpt-oss-120b</b> served by Groq for very fast inference "
    "(llama-3.3-70b remains available). The same model is reused with different temperatures and token limits "
    "depending on user settings (temperature 0-1, max tokens up to 1024). Image generation is handled by Pollinations.ai.", body))

story.append(Paragraph("2. What This Project Is About", h1))
story.append(Paragraph(
    "Strip AI is a personal AI assistant web application built as a React single-page dashboard (frontend-web) "
    "over a FastAPI gateway and a Python AI backend. It acts like a private ChatGPT-style workspace: you type a "
    "question in the AI Chat page and the Groq-hosted model answers according to your settings. The dashboard also "
    "exposes the LinkedIn post generator: it ships with a few-shot dataset of tagged posts and pipelines that use the "
    "LLM to extract metadata from raw posts and unify their tags, so it can write new posts that imitate a given "
    "writing style.", body))

story.append(Paragraph("3. Features", h1))
for f in [
    "Modern React dashboard (light lavender onebank-style): floating app window, top pill navigation bar with sliding glow indicator, icon side rail.",
    "Dashboard widgets: 3D Three.js hero card, Usage stat card with spring-animated bars and live API health pill, Quick Generate panel, animated Overview chart, Recent Activity grid.",
    "Right column: stacked 'AI models' cards (GPT-OSS 120B / Llama 3.3 70B / Mixtral) with spring hover effects, plus Toolbox subscriptions list.",
    "AI Chat page: real-time conversation with the Groq model via /api/chat, animated message bubbles, typing indicator, suggestion chips.",
    "Post Studio page: pick topic, length and format, generate LinkedIn posts through /api/post with few-shot style matching and copy-to-clipboard.",
    "History page and framer-motion page transitions between all sections.",
    "Legacy Streamlit UI retained (frontend/app.py): file upload in chat (txt, json, csv, pdf, images), settings panel, favorites and tags sections.",
    "LinkedIn post generator backend: choose topic tag, length and language; prompts reuse similar past posts.",
    "Preprocessing pipeline: extracts line count, language and tags from raw posts using an LLM chain, then unifies tags.",
    "Few-shot retrieval with pandas filtering of processed posts by length, language and tag.",
    "Image generation URLs for posts via Pollinations.ai.",
    "FastAPI gateway with health check, CORS for the Vite dev server, typed pydantic request models, and a Vite dev proxy on /api.",
]:
    story.append(li(f))

story.append(Paragraph("4. Project Description", h1))
story.append(Paragraph(
    "The application is split into three parts inside Generative_AIAgent. The backend holds all AI logic: "
    "llm_helper.py creates the Groq LLM client and loads secrets; few_shot.py loads data/processed_posts.json into "
    "pandas and filters examples; post_generator.py builds prompts and returns generated posts; preprocess.py enriches "
    "the raw dataset; api.py exposes everything as a FastAPI service on port 8000. The frontend (frontend-web) is a "
    "React 18 + TypeScript + Vite single-page dashboard: TopNav, SideRail, HeroCard (Three.js), StatCard, "
    "QuickGenerate, OverviewChart, RecentActivity, RightColumn, ChatView, PostStudio and History components, styled "
    "with a light lavender design system in src/index.css and animated with framer-motion. The Vite dev server proxies "
    "/api requests to the FastAPI backend. The legacy Streamlit page (frontend/app.py) is still available. Secrets "
    "live only in backend/.env, which git ignores.", body))

story.append(Paragraph("5. What You Should Understand Before Working On It", h1))
for p in [
    "Everything runs through one LLM helper - change the model name or provider only inside backend/llm_helper.py.",
    "Groq serves llama-3.3-70b-versatile on a free tier with rate limits; API errors surface as chat messages.",
    "Backend modules resolve their JSON data relative to the backend folder, so commands work from anywhere.",
    "Never commit .env; rotate keys immediately if they were ever pushed to a public repository.",
]:
    story.append(li(p))

story.append(PageBreak())
story.append(Paragraph("6. Pin-to-Pin Steps to Clone and Run", h1))
steps = [
    ("Install prerequisites", "Install Python 3.11+ and Git."),
    ("Clone", "git clone https://github.com/khanisherigidindla/Generative_AIAgent.git"),
    ("Enter folder", "cd Generative_AIAgent"),
    ("Virtual env", "python -m venv .venv then .venv\\Scripts\\activate (Windows) / source .venv/bin/activate (Mac/Linux)"),
    ("Install packages", "pip install -r Requirements.txt"),
    ("Add secrets", "Create backend/.env with GROQ_API_KEY=... (free key at console.groq.com/keys). GEMINI_API_KEY, OPENAI_API_KEY and OPENROUTER_API_KEY are optional backups."),
    ("Start backend", ".venv\\Scripts\\python -m uvicorn backend.api:app --port 8000  (or: powershell -File start_api.ps1)"),
    ("Start frontend", "cd frontend-web then npm install (first time) and npm run dev"),
    ("Use it", "Open http://localhost:5173 - the dashboard loads; Vite proxies /api/* to the backend on port 8000."),
    ("Optional legacy UI", "streamlit run frontend/app.py for the Streamlit chat on http://localhost:8501"),
]
st_table = [[str(i+1), a, b] for i,(a,b) in enumerate(steps)]
t2 = Table([["#","Step","Command / Detail"]] + st_table, colWidths=[0.9*cm, 3.4*cm, 11.7*cm])
t2.setStyle(TableStyle([("GRID",(0,0),(-1,-1),0.5,colors.grey), ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#e8eaf6")), ("FONTSIZE",(0,0),(-1,-1),9)]))
story.append(t2)

story.append(Paragraph("7. Security Notes", h1))
story.append(Paragraph(
    "backend/.env is listed in .gitignore so keys never reach GitHub. If a key was ever exposed publicly, revoke and "
    "regenerate it in the provider dashboard right away. Share the project only together with the .env.example "
    "template, not the real .env file.", body))

story.append(Paragraph("8. What Was Newly Added (v1.1 - React Dashboard Update)", h1))
story.append(Paragraph(
    "This release replaces the Streamlit UI as the primary interface with a modern React dashboard and adds a "
    "FastAPI gateway. Summary of every addition:", body))
added = [
    ("New API gateway (backend/api.py)", "FastAPI + Uvicorn service on port 8000 with /api/health, /api/chat and /api/post endpoints, CORS configured for http://localhost:5173, pydantic request models (ChatRequest, PostRequest)."),
    ("New React frontend (frontend-web/)", "Full rewrite as React 18 + TypeScript + Vite SPA replacing Streamlit as the main UI."),
    ("Dashboard layout", "App.tsx renders a floating app window with TopNav pill navigation (Dashboard / AI Chat / Post Studio / History), SideRail icon rail, and AnimatePresence page transitions."),
    ("3D hero card (HeroCard.tsx)", "Three.js (react-three-fiber) rotating torus-knot sculpture with floating spheres in the 'All models in one' card."),
    ("Usage stat card (StatCard.tsx)", "Spring-animated mini bar chart, request counter and live /api/health online/offline indicator."),
    ("Quick Generate (QuickGenerate.tsx)", "Topic chips + one-click LinkedIn post generation through /api/post with live draft preview and shimmer loading state."),
    ("Overview chart (OverviewChart.tsx)", "Monthly usage bar chart with staggered spring animations and 'trending' tooltip."),
    ("Recent Activity (RecentActivity.tsx)", "Session activity grid with colored avatars and staggered entrance animations."),
    ("AI model cards + Toolbox (RightColumn.tsx)", "Stacked VISA-style cards for GPT-OSS 120B / Llama 3.3 70B / Mixtral with spring hover, plus a Toolbox subscriptions list."),
    ("AI Chat page (ChatView.tsx)", "Full chat against /api/chat with animated bubbles, typing indicator, suggestion chips and auto-scroll."),
    ("Post Studio (PostStudio.tsx)", "Topic / Length / Format pickers, generation via /api/post, copy-to-clipboard output."),
    ("History page (History.tsx)", "Session history view with animated rows."),
    ("Typed API client (src/lib/api.ts)", "Shared TypeScript helpers for chat, post generation and health check."),
    ("Design system (src/index.css)", "Complete light lavender theme: gradient background, rounded white cards, pill nav, model-card stack, chart, chat and responsive breakpoints."),
    ("Dependencies added", "fastapi, uvicorn, pydantic, groq, langgraph, numpy, pillow, tiktoken in requirements.txt; frontend already had three, @react-three/fiber, @react-three/drei, framer-motion, gsap."),
    ("Project hygiene", "Lowercase requirements.txt refreshed with all real dependencies; .gitignore extended for node_modules/, frontend-web/dist/, log files and backend/.env."),
]
changelog = [["Area", "What was added"]] + [[a, b] for a, b in added]
t3 = Table(changelog, colWidths=[4.6*cm, 11.4*cm])
t3.setStyle(TableStyle([("GRID",(0,0),(-1,-1),0.5,colors.grey), ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#e8eaf6")), ("FONTSIZE",(0,0),(-1,-1),9)]))
story.append(t3)

story.append(Paragraph("9. Verification Performed", h1))
for v in [
    "pip install -r requirements.txt completes cleanly inside .venv.",
    "All backend modules import cleanly; few-shot dataset loads 13 tags; live Groq generation returns posts.",
    "uvicorn serves /api/health (ok), /api/chat and /api/post with real model replies.",
    "npm run build (tsc + vite) compiles with no errors; Vite serves the dashboard on :5173 and proxies /api to :8000 successfully.",
]:
    story.append(li(v))

doc.build(story)
print("Wrote", OUT)
