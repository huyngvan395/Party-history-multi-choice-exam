#!/usr/bin/env python3
"""
Extract clean text from all Studocu PDF files (`[studocu.com]*.pdf`) in docs/
using PyMuPDF (`pymupdf`), automatically removing Studocu watermarks, headers,
and footers, while preserving visually marked (colored/highlighted) answer cues.

Outputs:
  - docs/extracted_studocu_1.md
  - docs/extracted_studocu_2.md
  - docs/extracted_studocu_3.md
"""

from __future__ import annotations

import re
import sys
from pathlib import Path
from typing import List, Tuple

import pymupdf

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# Patterns matching Studocu watermarks, headers, footers, and tracking codes
WATERMARK_PATTERNS = [
    re.compile(r"downloaded\s+by\b", re.IGNORECASE),
    re.compile(r"studocu\s+is\s+not\s+sponsored", re.IGNORECASE),
    re.compile(r"endorsed\s+by\s+any\s+college", re.IGNORECASE),
    re.compile(r"lOMoARcPSD", re.IGNORECASE),
    re.compile(r"scan\s+to\s+open\s+on\s+(studocu|studeersnel)", re.IGNORECASE),
    re.compile(r"messages\.(downloaded_by|pdf_cover_qr_code_label|studocu_not_sponsored)", re.IGNORECASE),
    re.compile(r"https?://(www\.)?(studocu|studeersnel)\.(com|nl)\S*", re.IGNORECASE),
    re.compile(r"^\s*(studocu|studeersnel)\s*$", re.IGNORECASE),
    re.compile(r"^\s*Page\s+\d+\s+of\s+\d+\s*$", re.IGNORECASE),
    re.compile(r"^\s*Trang\s+\d+\s*/\s*\d+\s*$", re.IGNORECASE),
]


def is_watermark_line(line: str) -> bool:
    stripped = line.strip()
    if not stripped:
        return False
    for pat in WATERMARK_PATTERNS:
        if pat.search(stripped):
            return True
    # Bare page number alone on a line
    if re.fullmatch(r"\d{1,3}", stripped):
        return True
    return False


def is_colored_span(color_int: int) -> bool:
    """Return True if RGB color is distinctly non-black/non-gray (e.g., red/blue/green answer marker)."""
    r = (color_int >> 16) & 0xFF
    g = (color_int >> 8) & 0xFF
    b = color_int & 0xFF
    # Ignore pure black, dark gray, and white/light gray
    if max(r, g, b) - min(r, g, b) < 35:
        return False
    return True


def extract_page_lines(page: pymupdf.Page) -> List[str]:
    """Extract lines from a PDF page, noting colored or highlighted spans if present."""
    # Collect highlight annotation rects if any
    highlight_rects = []
    for annot in page.annots() or []:
        if annot.type[0] == 8:  # Highlight annotation
            highlight_rects.append(annot.rect)

    data = page.get_text("dict")
    lines_out: List[str] = []

    for block in data.get("blocks", []):
        if block.get("type") != 0:  # text blocks only
            continue
        for line in block.get("lines", []):
            spans = line.get("spans", [])
            parts: List[str] = []
            has_color = False
            has_highlight = False

            for sp in spans:
                txt = sp.get("text", "")
                if not txt:
                    continue
                parts.append(txt)
                if txt.strip() and is_colored_span(sp.get("color", 0)):
                    has_color = True
                if highlight_rects and txt.strip():
                    sp_rect = pymupdf.Rect(sp["bbox"])
                    if any(sp_rect.intersects(hr) for hr in highlight_rects):
                        has_highlight = True

            full_line = re.sub(r"[ \t]+", " ", "".join(parts)).strip()
            if not full_line or is_watermark_line(full_line):
                continue

            # Annotate only if an option-like line or short answer line is distinctly highlighted/colored
            if (has_color or has_highlight) and re.match(r"^[A-Da-d][\.\):]\s+", full_line):
                full_line = f"{full_line}  **[PDF đánh dấu màu/highlight]**"

            lines_out.append(full_line)

    return lines_out


def extract_pdf_to_md(pdf_path: Path, out_md: Path) -> Tuple[int, int]:
    """Extract a Studocu PDF into clean Markdown and return (page_count, line_count)."""
    doc = pymupdf.open(pdf_path)
    md_lines: List[str] = [
        f"# Trích xuất: {pdf_path.name}",
        f"_Nguồn: `{pdf_path.name}` ({len(doc)} trang)_",
        "",
    ]

    total_kept_lines = 0
    for idx, page in enumerate(doc, start=1):
        page_lines = extract_page_lines(page)
        if not page_lines:
            continue
        md_lines.append(f"## Trang {idx}")
        md_lines.extend(page_lines)
        md_lines.append("")
        total_kept_lines += len(page_lines)

    page_count = len(doc)
    doc.close()
    out_md.parent.mkdir(parents=True, exist_ok=True)
    out_md.write_text("\n".join(md_lines), encoding="utf-8")
    return page_count, total_kept_lines


def main() -> None:
    root_dir = Path(__file__).resolve().parent.parent
    docs_dir = root_dir / "docs"
    pdfs = sorted(
        p for p in docs_dir.glob("*.pdf") if p.name.lower().startswith("[studocu.com]")
    )
    if not pdfs:
        print("Không tìm thấy file PDF nào có tiền tố [studocu.com] trong docs/", file=sys.stderr)
        sys.exit(1)

    for idx, pdf_path in enumerate(pdfs, start=1):
        out_md = docs_dir / f"extracted_studocu_{idx}.md"
        pages, lines = extract_pdf_to_md(pdf_path, out_md)
        print(f"[OK] #{idx}: {pdf_path.name} -> docs/{out_md.name} ({pages} trang, {lines} dòng sạch)")


if __name__ == "__main__":
    main()
