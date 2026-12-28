#!/usr/bin/env python3
"""Generate drills.js and study-aids.js from ../network-plus-course/study-aids/.

Run: python3 build-study-aids.py
Outputs (same directory as this script):
  drills.js      -> window.DRILLS  {meta, generatorSpec, subnetting[], ports[], standards[], acronyms[]}
  study-aids.js  -> window.STUDY_AIDS {cheatIntro, cheatSections[{id,title,html}],
                                       labsIntro, labs[{id,n,title,module,time,html}]}
"""
import html
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE.parent / "network-plus-course" / "study-aids"


# ---------- minimal markdown -> HTML (headings, tables, lists, fences) ----------
def inline(text):
    codes = []

    def stash(m):
        codes.append(m.group(1))
        return f"\x00{len(codes) - 1}\x00"

    text = re.sub(r"`([^`]+)`", stash, text)
    text = html.escape(text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"<em>\1</em>", text)
    text = re.sub(r"\x00(\d+)\x00",
                  lambda m: f"<code>{html.escape(codes[int(m.group(1))])}</code>", text)
    return text


def split_row(line):
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    if line.endswith("|"):
        line = line[:-1]
    return [c.strip() for c in line.split("|")]


def md_to_html(md):
    lines = md.split("\n")
    out = []
    i = 0
    list_stack = []  # list of (indent, tag)

    def close_lists(to_indent=-1):
        while list_stack and list_stack[-1][0] > to_indent:
            out.append(f"</li></{list_stack.pop()[1]}>")

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        # fenced code (possibly indented inside a list item)
        if stripped.startswith("```"):
            close_lists()
            i += 1
            buf = []
            while i < len(lines) and not lines[i].strip().startswith("```"):
                buf.append(lines[i][1:] if lines[i].startswith(" ") else lines[i])
                i += 1
            i += 1  # closing fence
            indents = [len(b) - len(b.lstrip()) for b in buf if b.strip()]
            cut = min(indents) if indents else 0
            buf = [b[cut:] for b in buf]
            out.append('<pre class="exhibit"><code>'
                       + html.escape("\n".join(buf).rstrip()) + "</code></pre>")
            continue

        if not stripped:
            i += 1
            continue

        if re.fullmatch(r"-{3,}", stripped):
            close_lists()
            out.append("<hr>")
            i += 1
            continue

        m = re.match(r"^(#{1,4})\s+(.*)$", stripped)
        if m:
            close_lists()
            lvl = len(m.group(1))
            out.append(f"<h{lvl}>{inline(m.group(2))}</h{lvl}>")
            i += 1
            continue

        # table: header row followed by separator row
        if stripped.startswith("|") and i + 1 < len(lines) \
                and re.fullmatch(r"\|?[\s:|-]+\|?", lines[i + 1].strip()) \
                and "-" in lines[i + 1]:
            close_lists()
            head = split_row(stripped)
            i += 2
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append(split_row(lines[i]))
                i += 1
            out.append('<div class="tablewrap"><table><thead><tr>'
                       + "".join(f"<th>{inline(c)}</th>" for c in head)
                       + "</tr></thead><tbody>"
                       + "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>"
                                 for r in rows)
                       + "</tbody></table></div>")
            continue

        # list item (bullet or numbered, any indent)
        m = re.match(r"^(\s*)(?:[-*]|(\d+)\.)\s+(.*)$", line)
        if m:
            indent = len(m.group(1))
            tag = "ol" if m.group(2) else "ul"
            if list_stack and list_stack[-1][0] == indent and list_stack[-1][1] != tag:
                close_lists(indent - 1)
            while list_stack and list_stack[-1][0] > indent:
                out.append(f"</li></{list_stack.pop()[1]}>")
            if not list_stack or list_stack[-1][0] < indent:
                start = f' start="{m.group(2)}"' if tag == "ol" and m.group(2) not in (None, "1") else ""
                out.append(f"<{tag}{start}>")
                list_stack.append((indent, tag))
            else:
                out.append("</li>")
            out.append(f"<li>{inline(m.group(3))}")
            i += 1
            # continuation lines belonging to this item (indented, not a new block)
            while i < len(lines):
                nxt = lines[i]
                if not nxt.strip() or nxt.strip().startswith("```"):
                    break
                if re.match(r"^\s*(?:[-*]|\d+\.)\s+", nxt) or nxt.strip().startswith(("#", "|")):
                    break
                if len(nxt) - len(nxt.lstrip()) >= 2:
                    out.append(" " + inline(nxt.strip()))
                    i += 1
                else:
                    break
            continue

        # paragraph (join wrapped lines)
        close_lists()
        buf = [stripped]
        i += 1
        while i < len(lines):
            nxt = lines[i]
            if not nxt.strip() or nxt.strip().startswith(("```", "#", "|")) \
                    or re.match(r"^\s*(?:[-*]|\d+\.)\s+", nxt) \
                    or re.fullmatch(r"-{3,}", nxt.strip()):
                break
            buf.append(nxt.strip())
            i += 1
        out.append(f"<p>{inline(' '.join(buf))}</p>")

    close_lists()
    return "\n".join(out)


def split_sections(md, pattern):
    """Split markdown at headings matching pattern -> (intro_md, [(title, body_md)])."""
    parts = re.split(rf"(?m)^## ({pattern}.*)$", md)
    intro = parts[0]
    sections = [(parts[j].strip(), parts[j + 1]) for j in range(1, len(parts), 2)]
    return intro, sections


def main():
    drills = json.loads((SRC / "drills.json").read_text())
    out_drills = {
        "meta": drills["meta"],
        "generatorSpec": drills["subnetting"]["generator_spec"],
        "subnetting": drills["subnetting"]["items"],
        "ports": drills["ports"]["items"],
        "standards": drills["standards"]["items"],
        "acronyms": drills["acronyms"]["items"],
    }
    (HERE / "drills.js").write_text(
        "window.DRILLS = " + json.dumps(out_drills, ensure_ascii=False) + ";\n")

    cheat_md = (SRC / "cheat-sheets.md").read_text()
    cheat_intro, cheat_secs = split_sections(cheat_md, r"[A-H]\.\s")
    cheat_sections = [{
        "id": "cheat-" + title.split(".")[0].lower(),
        "title": title,
        "html": md_to_html(body),
    } for title, body in cheat_secs]

    labs_md = (SRC / "packet-tracer-labs.md").read_text()
    labs_intro_md, lab_secs = split_sections(labs_md, r"Lab \d+ —")
    labs = []
    for title, body in lab_secs:
        n = int(re.match(r"Lab (\d+)", title).group(1))
        module = re.search(r"\*\*Module:\*\*\s*([^\n]+)", body)
        time_ = re.search(r"\*\*Time:\*\*\s*([^\n]+)", body)
        labs.append({
            "id": f"lab-{n:02d}",
            "n": n,
            "title": title,
            "module": module.group(1).strip() if module else "",
            "time": time_.group(1).strip() if time_ else "",
            "html": md_to_html(body),
        })
    labs.sort(key=lambda x: x["n"])
    assert len(labs) == 14, f"expected 14 labs, got {len(labs)}"
    assert len(cheat_sections) == 8, f"expected 8 cheat sections, got {len(cheat_sections)}"

    study = {
        "cheatIntro": md_to_html(cheat_intro),
        "cheatSections": cheat_sections,
        "labsIntro": md_to_html(labs_intro_md),
        "labs": labs,
    }
    (HERE / "study-aids.js").write_text(
        "window.STUDY_AIDS = " + json.dumps(study, ensure_ascii=False) + ";\n")

    print("drills.js:", {k: len(v) for k, v in out_drills.items() if isinstance(v, list)})
    print("study-aids.js: cheat sections", len(cheat_sections), "| labs", len(labs))


if __name__ == "__main__":
    main()
