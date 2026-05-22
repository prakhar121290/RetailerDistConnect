"""Convert TECHNICAL_DOCUMENTATION.md → PDF using ReportLab Platypus.

Parses the markdown line-by-line and emits styled flowables. Handles:
  • H1/H2/H3 headings
  • Paragraphs (with **bold**, `code`, [link](url))
  • Bulleted lists
  • Tables (GFM pipe syntax)
  • Fenced code blocks (```...```)
  • Horizontal rules (---)
"""
from __future__ import annotations
import re
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    HRFlowable,
    Preformatted,
    KeepTogether,
)

ROOT = Path("/app")
SRC = ROOT / "TECHNICAL_DOCUMENTATION.md"
OUT = ROOT / "TECHNICAL_DOCUMENTATION.pdf"

PINK = colors.HexColor("#be185d")
TEAL = colors.HexColor("#0f766e")
SLATE = colors.HexColor("#1f2937")
MUTED = colors.HexColor("#6b7280")
LIGHT_BG = colors.HexColor("#fce7f3")
ROW_ALT = colors.HexColor("#fafafa")
BORDER = colors.HexColor("#e5e7eb")
CODE_BG = colors.HexColor("#1f2937")
INLINE_CODE_BG = colors.HexColor("#f3f4f6")

base = getSampleStyleSheet()


def make_styles():
    return {
        "h1": ParagraphStyle("h1", parent=base["Heading1"], fontName="Helvetica-Bold",
                             fontSize=20, leading=24, textColor=PINK, spaceBefore=14, spaceAfter=10,
                             borderPadding=(0, 0, 4, 0)),
        "h2": ParagraphStyle("h2", parent=base["Heading2"], fontName="Helvetica-Bold",
                             fontSize=14, leading=18, textColor=TEAL, spaceBefore=14, spaceAfter=8),
        "h3": ParagraphStyle("h3", parent=base["Heading3"], fontName="Helvetica-Bold",
                             fontSize=11, leading=15, textColor=SLATE, spaceBefore=10, spaceAfter=6),
        "body": ParagraphStyle("body", parent=base["BodyText"], fontName="Helvetica",
                               fontSize=9.5, leading=13, textColor=SLATE, spaceAfter=4),
        "bullet": ParagraphStyle("bullet", parent=base["BodyText"], fontName="Helvetica",
                                 fontSize=9.5, leading=13, textColor=SLATE, leftIndent=14,
                                 bulletIndent=4, spaceAfter=2),
        "code": ParagraphStyle("code", parent=base["BodyText"], fontName="Courier",
                               fontSize=8.5, leading=11, textColor=colors.white,
                               backColor=CODE_BG, borderPadding=6, leftIndent=2, rightIndent=2,
                               spaceBefore=4, spaceAfter=6),
        "cover_title": ParagraphStyle("ct", parent=base["Title"], fontName="Helvetica-Bold",
                                      fontSize=34, leading=40, textColor=PINK, alignment=1),
        "cover_sub": ParagraphStyle("cs", parent=base["BodyText"], fontName="Helvetica",
                                    fontSize=14, leading=18, textColor=MUTED, alignment=1,
                                    spaceAfter=20),
        "cover_meta": ParagraphStyle("cm", parent=base["BodyText"], fontName="Helvetica",
                                     fontSize=10, leading=14, textColor=SLATE, alignment=1),
        "badge_row": ParagraphStyle("br", parent=base["BodyText"], fontName="Helvetica-Bold",
                                    fontSize=9, leading=14, textColor=colors.HexColor("#831843"),
                                    alignment=1, spaceAfter=20),
    }


def inline_md(text: str) -> str:
    """Translate inline markdown to ReportLab mini-HTML."""
    # Escape ampersands first (but not entities)
    text = re.sub(r"&(?!(?:amp|lt|gt|nbsp|#\d+);)", "&amp;", text)
    text = text.replace("<", "&lt;").replace(">", "&gt;")
    # Bold **x**
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    # Italic *x* (avoid bold leftovers)
    text = re.sub(r"(?<!\*)\*(?!\*)([^*\n]+?)\*(?!\*)", r"<i>\1</i>", text)
    # Inline code `x`
    text = re.sub(
        r"`([^`]+)`",
        lambda m: f'<font name="Courier" backColor="#f3f4f6" color="#be185d">{m.group(1)}</font>',
        text,
    )
    # Links [text](url)
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2" color="#be185d">\1</a>', text)
    return text


def parse_table(lines: list[str], start: int) -> tuple[list[list[str]], int]:
    """Parse a GFM pipe table starting at lines[start]. Returns (rows, next_idx)."""
    rows = []
    i = start
    while i < len(lines) and "|" in lines[i]:
        line = lines[i].strip().strip("|")
        cells = [c.strip() for c in line.split("|")]
        # Skip separator row (---|---|---)
        if all(re.fullmatch(r":?-+:?", c) for c in cells if c):
            i += 1
            continue
        rows.append(cells)
        i += 1
    return rows, i


def build_table(rows: list[list[str]], styles) -> Table:
    if not rows:
        return Spacer(1, 0.1 * cm)
    # Render each cell through inline_md → Paragraph for wrapping
    cell_style = ParagraphStyle(
        "cell", parent=styles["body"], fontSize=8.5, leading=11, spaceAfter=0
    )
    header_style = ParagraphStyle(
        "th", parent=cell_style, fontName="Helvetica-Bold",
        textColor=colors.HexColor("#831843"),
    )
    data = []
    for ridx, row in enumerate(rows):
        styled = [
            Paragraph(inline_md(c), header_style if ridx == 0 else cell_style)
            for c in row
        ]
        data.append(styled)

    col_count = max(len(r) for r in data)
    # Equal column widths
    avail_width = A4[0] - 3 * cm
    col_widths = [avail_width / col_count] * col_count

    tbl = Table(data, colWidths=col_widths, hAlign="LEFT", repeatRows=1)
    style = TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), LIGHT_BG),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ])
    # Alternating row colors
    for ridx in range(1, len(data)):
        if ridx % 2 == 0:
            style.add("BACKGROUND", (0, ridx), (-1, ridx), ROW_ALT)
    tbl.setStyle(style)
    return tbl


def build_flowables(md_text: str, styles) -> list:
    flow = []
    # --- Cover page ---
    flow.append(Spacer(1, 4 * cm))
    flow.append(Paragraph("BabyConnect", styles["cover_title"]))
    flow.append(Paragraph("Retail Connect — Technical Documentation", styles["cover_sub"]))
    badges = "  •  ".join(["React 19", "FastAPI", "MongoDB", "JWT + Argon2", "Stripe", "Kubernetes"])
    flow.append(Paragraph(badges, styles["badge_row"]))
    flow.append(Spacer(1, 1.5 * cm))
    flow.append(Paragraph(
        "Version 1.0.0  •  May 2026<br/>B2B Marketplace for Baby-Care Industry (India)",
        styles["cover_meta"],
    ))
    flow.append(PageBreak())

    # --- Body ---
    lines = md_text.splitlines()
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        # Fenced code block
        if stripped.startswith("```"):
            i += 1
            code_lines = []
            while i < len(lines) and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            if code_lines:
                code_text = "\n".join(code_lines)
                flow.append(Preformatted(code_text, styles["code"]))
            i += 1  # skip closing ```
            continue

        # Horizontal rule
        if stripped in ("---", "***", "___"):
            flow.append(Spacer(1, 0.2 * cm))
            flow.append(HRFlowable(width="100%", thickness=0.6, color=BORDER))
            flow.append(Spacer(1, 0.2 * cm))
            i += 1
            continue

        # Table (line starts with | and next line is |---|)
        if "|" in stripped and i + 1 < len(lines) and re.search(r"\|\s*:?-+", lines[i + 1]):
            rows, next_i = parse_table(lines, i)
            flow.append(build_table(rows, styles))
            flow.append(Spacer(1, 0.25 * cm))
            i = next_i
            continue

        # Headings
        if stripped.startswith("# "):
            flow.append(Paragraph(inline_md(stripped[2:]), styles["h1"]))
            flow.append(HRFlowable(width="100%", thickness=1.5, color=PINK,
                                   spaceBefore=2, spaceAfter=4))
            i += 1
            continue
        if stripped.startswith("## "):
            flow.append(Paragraph(inline_md(stripped[3:]), styles["h2"]))
            flow.append(HRFlowable(width="100%", thickness=0.4, color=BORDER,
                                   spaceBefore=1, spaceAfter=4))
            i += 1
            continue
        if stripped.startswith("### "):
            flow.append(Paragraph(inline_md(stripped[4:]), styles["h3"]))
            i += 1
            continue
        if stripped.startswith("#### "):
            flow.append(Paragraph(inline_md(stripped[5:]), styles["h3"]))
            i += 1
            continue

        # Bulleted list
        if re.match(r"^[-*+]\s+", stripped):
            text = re.sub(r"^[-*+]\s+", "", stripped)
            flow.append(Paragraph(inline_md(text), styles["bullet"], bulletText="•"))
            i += 1
            continue

        # Ordered list
        m = re.match(r"^(\d+)\.\s+(.*)", stripped)
        if m:
            flow.append(Paragraph(
                f"{m.group(1)}. {inline_md(m.group(2))}",
                styles["bullet"],
            ))
            i += 1
            continue

        # Blank line
        if not stripped:
            flow.append(Spacer(1, 0.15 * cm))
            i += 1
            continue

        # Plain paragraph (collect continuation lines)
        para_lines = [line]
        i += 1
        while (
            i < len(lines)
            and lines[i].strip()
            and not re.match(r"^(#{1,6}\s|[-*+]\s|\d+\.\s|```|---|\|)", lines[i].strip())
        ):
            para_lines.append(lines[i])
            i += 1
        para_text = " ".join(l.strip() for l in para_lines)
        flow.append(Paragraph(inline_md(para_text), styles["body"]))

    return flow


def header_footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(MUTED)
    # Footer: page number + project name
    canvas.drawString(1.5 * cm, 1 * cm, "BabyConnect — Technical Documentation")
    canvas.drawRightString(A4[0] - 1.5 * cm, 1 * cm, f"Page {doc.page}")
    canvas.restoreState()


def main() -> None:
    styles = make_styles()
    md_text = SRC.read_text(encoding="utf-8")
    flowables = build_flowables(md_text, styles)

    doc = SimpleDocTemplate(
        str(OUT),
        pagesize=A4,
        leftMargin=1.5 * cm,
        rightMargin=1.5 * cm,
        topMargin=1.8 * cm,
        bottomMargin=1.8 * cm,
        title="BabyConnect — Technical Documentation",
        author="BabyConnect Engineering",
    )
    doc.build(flowables, onFirstPage=header_footer, onLaterPages=header_footer)
    size_kb = OUT.stat().st_size // 1024
    print(f"✅ PDF generated: {OUT} ({size_kb} KB, {len(flowables)} flowables)")


if __name__ == "__main__":
    main()
