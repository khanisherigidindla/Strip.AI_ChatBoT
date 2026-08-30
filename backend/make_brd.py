# Generates BRD.pdf - a business requirements document for Strip AI.
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib.enums import TA_CENTER
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib import colors
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "BRD.pdf")

styles = getSampleStyleSheet()
title_s = ParagraphStyle("T", parent=styles["Title"], fontSize=24, spaceAfter=4)
sub_s = ParagraphStyle("S", parent=styles["Normal"], alignment=TA_CENTER, textColor=colors.grey, fontSize=11)
h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=15, textColor=colors.HexColor("#1a237e"), spaceBefore=16, spaceAfter=6)
h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=12, spaceBefore=10, spaceAfter=4)
body = ParagraphStyle("B", parent=styles["BodyText"], fontSize=10.5, leading=16)
bullet = ParagraphStyle("L", parent=body, leftIndent=14, bulletIndent=4)
num = ParagraphStyle("N", parent=body, leftIndent=18, firstLineIndent=-12)

def li(t): return Paragraph(t, bullet, bulletText="-")
def step(n, t): return Paragraph(f"<b>{n}.</b> {t}", num)

def grid(t):
    t.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e8eaf6")),
        ("FONTSIZE", (0, 0), (-1, -1), 9.5),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    return t

doc = SimpleDocTemplate(OUT, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm, title="Strip AI - BRD")
s = []

# ---------- cover ----------
s.append(Spacer(1, 60))
s.append(Paragraph("Business Requirements Document", title_s))
s.append(Paragraph("Strip AI - Hybrid AI Assistant Platform", sub_s))
s.append(Spacer(1, 30))
meta = Table([
    ["Document", "Business Requirements Document (BRD)"],
    ["Product", "Strip AI (Generative_AIAgent)"],
    ["Version", "1.1"],
    ["Status", "Implemented - v1.1 React Dashboard release"],
    ["Prepared by", "Khanish Erigidindla, Project Lead"],
    ["Support", "support@stripai.com"],
], colWidths=[4.5*cm, 11.5*cm])
meta.setStyle(TableStyle([("GRID", (0,0), (-1,-1), 0.5, colors.grey), ("FONTSIZE", (0,0), (-1,-1), 10)]))
s.append(meta)
s.append(PageBreak())

# ---------- 1 ----------
s.append(Paragraph("1. Background", h1))
s.append(Paragraph(
    "Our team spends a good part of every week writing content for LinkedIn, answering the same kind of "
    "questions, and digging through documents just to pull out a few facts. We already had a working prototype "
    "of Strip AI built with Streamlit, which proved the idea: a single assistant, wired to a fast language model, "
    "could handle both chatting and content drafting in one place.", body))
s.append(Paragraph(
    "The prototype, however, looked like a data-tool demo rather than a product. It was dark, form-heavy, and "
    "hard to navigate. This document describes what we set out to fix, what we actually built in the v1.1 "
    "release, and how the finished system behaves end to end.", body))

# ---------- 2 ----------
s.append(Paragraph("2. Objectives", h1))
for x in [
    "Give the assistant a proper product face: a clean, modern dashboard that a non-technical user can pick up without instructions.",
    "Keep the two things users actually do - asking questions and generating LinkedIn posts - no more than one click away.",
    "Move the interface off Streamlit onto a real web stack (React) so the product can grow: routing, theming, components, future authentication.",
    "Keep the AI layer unchanged where it already worked, and expose it through a small, well-defined HTTP API.",
    "Have every dependency written down and installable in one command, on any machine.",
]:
    s.append(li(x))
