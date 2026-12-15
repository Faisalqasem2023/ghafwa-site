#!/usr/bin/env python3
"""Builds the legal pages of ghafwa.app from the app's Markdown sources.

    python3 _src/build.py

Reads _src/legal/*.md (the same text the app ships in app/assets/legal/)
and the values in _src/site.json, and writes privacy.html and terms.html.
The other pages are written by hand in _src/pages/; this fills in their
shared head, header and footer and writes them to the site root.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "_src"
CFG = json.loads((SRC / "site.json").read_text(encoding="utf-8"))

# Bumped on every build so browsers fetch the new CSS/JS instead of a cached copy.
VERSION = __import__("time").strftime("%Y%m%d%H%M")

PLACEHOLDERS = {
    "[اسم الجهة]": "entity",
    "[المدينة]": "city",
    "[رقم السجل التجاري]": "cr",
    "[إيميل التواصل]": "email",
}


def fill(text: str) -> str:
    """Puts site.json values in place of the [..] placeholders.

    A value that is still empty is shown as a yellow mark, so a missing
    detail is obvious on the page rather than silently blank."""
    for token, key in PLACEHOLDERS.items():
        value = CFG.get(key, "").strip()
        if not value:
            rep = f'<mark class="todo" title="{html.escape(token)}">تُحدَّد قريبًا</mark>'
        elif key == "email":
            rep = f'<a class="mail" href="mailto:{value}">{value}</a>'
        else:
            rep = html.escape(value)
        text = text.replace(token, rep)
    return text


def inline(s: str) -> str:
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    return fill(s)


ARABIC_NUM = re.compile(r"^([٠-٩0-9]+)\.\s+(.*)")


def md_to_html(md: str):
    """A small converter for the subset the legal files use: headings,
    bold, tables, bullet lists, Arabic-numbered lists, and '\\' breaks."""
    lines = md.splitlines()
    out, toc = [], []
    title = ""
    i = 0
    para: list[str] = []

    def flush():
        if para:
            out.append("<p>" + "<br>".join(inline(p) for p in para) + "</p>")
            para.clear()

    while i < len(lines):
        line = lines[i].rstrip()
        if line.startswith("# "):
            flush()
            title = line[2:].strip()
        elif line.startswith("## "):
            flush()
            text = line[3:].strip()
            anchor = f"a{len(toc) + 1}"
            toc.append((anchor, text))
            out.append(f'<h2 id="{anchor}">{inline(text)}</h2>')
        elif line.startswith("|"):
            flush()
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                if not all(re.fullmatch(r":?-+:?", c) for c in cells):
                    rows.append(cells)
                i += 1
            head, body = rows[0], rows[1:]
            t = ['<div class="table"><table><thead><tr>']
            t += [f"<th>{inline(c)}</th>" for c in head]
            t.append("</tr></thead><tbody>")
            for r in body:
                t.append("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>")
            t.append("</tbody></table></div>")
            out.append("".join(t))
            continue
        elif line.startswith("- "):
            flush()
            items = []
            while i < len(lines) and lines[i].startswith("- "):
                items.append(f"<li>{inline(lines[i][2:].strip())}</li>")
                i += 1
            out.append("<ul>" + "".join(items) + "</ul>")
            continue
        elif ARABIC_NUM.match(line):
            flush()
            items = []
            while i < len(lines):
                m = ARABIC_NUM.match(lines[i].rstrip())
                if m:
                    items.append(f"<li>{inline(m.group(2))}</li>")
                    i += 1
                elif not lines[i].strip() and i + 1 < len(lines) and ARABIC_NUM.match(lines[i + 1]):
                    i += 1
                else:
                    break
            out.append("<ol>" + "".join(items) + "</ol>")
            continue
        elif not line.strip():
            flush()
        else:
            para.append(line[:-1] if line.endswith("\\") else line)
        i += 1
    flush()
    return title, toc, "\n".join(out)


def parts(text: str) -> str:
    for name in ("head", "header", "footer"):
        text = text.replace("{{%s}}" % name, (SRC / f"{name}.part").read_text(encoding="utf-8").strip())
    text = text.replace("{{v}}", VERSION)
    return text.replace("{{email}}", CFG.get("email", "").strip())


def page(slug: str, md_file: str, description: str, current: str):
    title, toc, body = md_to_html((SRC / "legal" / md_file).read_text(encoding="utf-8"))
    # The effective date + version paragraph comes first; show it as a meta line.
    meta, rest = body.split("\n", 1)
    toc_html = "".join(f'<li><a href="#{a}">{html.escape(t)}</a></li>' for a, t in toc)
    tpl = parts((SRC / "legal.html").read_text(encoding="utf-8"))
    out = (
        tpl.replace("{{title}}", title)
        .replace("{{slug}}", slug)
        .replace("{{description}}", description)
        .replace("{{meta}}", meta.replace("<p>", '<p class="meta">', 1))
        .replace("{{toc}}", toc_html)
        .replace("{{body}}", rest)
        .replace(f'href="/{current}"', f'href="/{current}" aria-current="page"')
    )
    (ROOT / f"{slug}.html").write_text(out, encoding="utf-8")
    print("wrote", slug + ".html")


page("privacy", "privacy_ar.md",
     "سياسة خصوصية تطبيق سند: البيانات التي نجمعها، وأغراضها، ومدة حفظها، وحقوقك وطريقة ممارستها.",
     "privacy")
page("terms", "terms_ar.md",
     "شروط استخدام تطبيق سند: الحساب، والاستخدام المقبول، والاشتراكات، والمسؤولية.",
     "terms")

for src in sorted((SRC / "pages").glob("*.html")):
    out = parts(src.read_text(encoding="utf-8"))
    out = out.replace(f'href="/{src.stem}">', f'href="/{src.stem}" aria-current="page">')
    (ROOT / src.name).write_text(out, encoding="utf-8")
    print("wrote", src.name)
