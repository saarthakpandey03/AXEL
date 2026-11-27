"""Format-aware text extraction for uploaded documents."""

import csv
import html
import json
import os
import re
from pathlib import Path


TEXT_EXTENSIONS = {
    ".txt", ".md", ".py", ".js", ".jsx", ".ts", ".tsx", ".html",
    ".css", ".java", ".c", ".h", ".cpp", ".cc", ".sql", ".xml",
    ".yaml", ".yml", ".log",
}
SUPPORTED_EXTENSIONS = TEXT_EXTENSIONS | {
    ".pdf", ".docx", ".pptx", ".xlsx", ".xls", ".csv", ".json", ".rtf",
}


def _parse_rtf(raw: str) -> str:
    raw = re.sub(r"\\'[0-9a-fA-F]{2}", "", raw)
    raw = re.sub(r"\\(par|line|tab)\b", "\n", raw)
    raw = re.sub(r"\\[a-zA-Z]+-?\d* ?", "", raw)
    raw = re.sub(r"\\[^a-zA-Z]", "", raw)
    return html.unescape(re.sub(r"[{}]", "", raw))


def _parse_pdf(path: str) -> str:
    from pypdf import PdfReader
    reader = PdfReader(path)
    sections = [f"[Page {index + 1}]\n{page.extract_text() or ''}" for index, page in enumerate(reader.pages)]
    return "\n\n".join(section for section in sections if section.strip())


def _parse_docx(path: str) -> str:
    from docx import Document
    document = Document(path)
    parts = []
    for paragraph in document.paragraphs:
        text = paragraph.text.strip()
        if text:
            parts.append(f"{paragraph.style.name}: {text}" if paragraph.style.name.startswith("Heading") else text)
    for table_index, table in enumerate(document.tables, 1):
        parts.append(f"[Table {table_index}]")
        parts.extend(" | ".join(cell.text.strip() for cell in row.cells) for row in table.rows)
    return "\n".join(parts)


def _parse_pptx(path: str) -> str:
    from pptx import Presentation
    presentation = Presentation(path)
    slides = []
    for number, slide in enumerate(presentation.slides, 1):
        pieces = []
        for shape in slide.shapes:
            if getattr(shape, "has_text_frame", False) and shape.text.strip():
                pieces.append(shape.text.strip())
            if getattr(shape, "has_table", False):
                pieces.extend(" | ".join(cell.text.strip() for cell in row.cells) for row in shape.table.rows)
        if pieces:
            slides.append(f"[Slide {number}]\n" + "\n".join(pieces))
    return "\n\n".join(slides)


def _parse_xlsx(path: str) -> str:
    from openpyxl import load_workbook
    workbook = load_workbook(path, read_only=True, data_only=True)
    parts = []
    try:
        for sheet in workbook.worksheets:
            parts.append(f"[Sheet: {sheet.title}]")
            for row in sheet.iter_rows(values_only=True):
                values = ["" if value is None else str(value) for value in row]
                if any(value.strip() for value in values):
                    parts.append(" | ".join(values))
    finally:
        workbook.close()
    return "\n".join(parts)


def _parse_xls(path: str) -> str:
    import pandas as pd
    sheets = pd.read_excel(path, sheet_name=None, engine="xlrd", dtype=str)
    parts = []
    for name, frame in sheets.items():
        parts.append(f"[Sheet: {name}]")
        if not frame.empty:
            parts.append(frame.fillna("").to_csv(index=False))
    return "\n".join(parts)


def _parse_csv(path: str) -> str:
    with open(path, "r", encoding="utf-8-sig", newline="") as stream:
        return "\n".join(" | ".join(row) for row in csv.reader(stream))


def load(file_path: str) -> str:
    path = Path(file_path)
    if not path.is_file():
        raise FileNotFoundError("Uploaded document was not found.")
    extension = path.suffix.lower()
    if extension not in SUPPORTED_EXTENSIONS:
        if extension in {".doc", ".ppt"}:
            raise ValueError(f"The {extension.upper()} format is not supported by an installed reliable parser. Save it as DOCX or PPTX and upload again.")
        raise ValueError(f"Unsupported file format: {extension or 'unknown'}.")
    try:
        if extension == ".pdf":
            text = _parse_pdf(str(path))
        elif extension == ".docx":
            text = _parse_docx(str(path))
        elif extension == ".pptx":
            text = _parse_pptx(str(path))
        elif extension == ".xlsx":
            text = _parse_xlsx(str(path))
        elif extension == ".xls":
            text = _parse_xls(str(path))
        elif extension == ".csv":
            text = _parse_csv(str(path))
        elif extension == ".json":
            with open(path, "r", encoding="utf-8-sig") as stream:
                text = json.dumps(json.load(stream), ensure_ascii=False, indent=2)
        elif extension == ".rtf":
            with open(path, "r", encoding="utf-8-sig", errors="replace") as stream:
                text = _parse_rtf(stream.read())
        elif extension == ".html":
            from bs4 import BeautifulSoup
            with open(path, "r", encoding="utf-8-sig", errors="replace") as stream:
                text = BeautifulSoup(stream.read(), "html.parser").get_text("\n", strip=True)
        elif extension == ".xml":
            import xml.etree.ElementTree as ET
            root = ET.parse(path).getroot()
            text = "\n".join(" ".join(piece.strip() for piece in element.itertext() if piece.strip()) for element in root.iter())
        else:
            with open(path, "r", encoding="utf-8-sig", errors="replace") as stream:
                text = stream.read()
    except (ValueError, FileNotFoundError):
        raise
    except Exception as error:
        raise ValueError(f"Could not read {extension.lstrip('.').upper()} file: {error}") from error
    text = text.strip()
    if not text:
        raise ValueError("No readable text was found in this file.")
    return text
