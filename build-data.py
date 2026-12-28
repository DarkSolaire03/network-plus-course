#!/usr/bin/env python3
"""Generate data.js for the Network+ Course Portal from course-data.json + full-text markdown.
Run after full-text modules change: python3 build-data.py
Fails loudly if any of the 85 lessons is missing from the markdown."""
import json, pathlib, re, html, sys
ROOT = pathlib.Path(__file__).resolve().parent
COURSE = ROOT.parent / "network-plus-course"
data = json.loads((COURSE / "course-data.json").read_text())

def inline(s):
    s = html.escape(s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'(?<!\*)\*([^*\n]+?)\*(?!\*)', r'<em>\1</em>', s)
    s = re.sub(r'`([^`]+?)`', r'<code>\1</code>', s)
    s = re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', r'<a href="\2" target="_blank" rel="noopener">\1</a>', s)
    return s

def md_to_html(md):
    out, lines, i = [], md.split('\n'), 0
    while i < len(lines):
        line = lines[i].rstrip()
        if not line.strip(): i += 1; continue
        m = re.match(r'^(#{2,5})\s+(.*)', line)
        if m:
            lvl = min(len(m.group(1)) + 1, 6)
            out.append(f'<h{lvl}>{inline(m.group(2).strip())}</h{lvl}>'); i += 1; continue
        if re.match(r'^\s*\|.*\|\s*$', line) and i + 1 < len(lines) and re.match(r'^\s*\|[\s:|-]+\|\s*$', lines[i+1]):
            head = [c.strip() for c in line.strip().strip('|').split('|')]; i += 2; rows = []
            while i < len(lines) and re.match(r'^\s*\|.*\|\s*$', lines[i]):
                rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')]); i += 1
            t = '<div class="tablewrap"><table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in head) + '</tr></thead><tbody>'
            for r in rows: t += '<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>'
            out.append(t + '</tbody></table></div>'); continue
        if re.match(r'^\s*[-*]\s+', line):
            items = []
            while i < len(lines) and re.match(r'^\s*[-*]\s+', lines[i]):
                items.append(re.sub(r'^\s*[-*]\s+', '', lines[i].rstrip())); i += 1
            out.append('<ul>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ul>'); continue
        if re.match(r'^\s*\d+[.)]\s+', line):
            items = []
            while i < len(lines) and re.match(r'^\s*\d+[.)]\s+', lines[i]):
                items.append(re.sub(r'^\s*\d+[.)]\s+', '', lines[i].rstrip())); i += 1
            out.append('<ol>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ol>'); continue
        if line.strip() in ('---', '***'): out.append('<hr>'); i += 1; continue
        if line.lstrip().startswith('>'):
            qs = []
            while i < len(lines) and lines[i].lstrip().startswith('>'):
                qs.append(lines[i].lstrip()[1:].strip()); i += 1
            out.append(f'<blockquote>{inline(" ".join(qs))}</blockquote>'); continue
        para = [line.strip()]; i += 1
        while i < len(lines) and lines[i].strip() and not re.match(r'^(#{2,5}\s|\s*[-*]\s|\s*\d+[.)]\s|\s*\|)', lines[i]):
            para.append(lines[i].strip()); i += 1
        out.append(f'<p>{inline(" ".join(para))}</p>')
    return '\n'.join(out)

def split_lessons(md, titles):
    """Split module markdown into {title: markdown} by ## headings matching lesson titles."""
    parts = re.split(r'(?m)^##\s+', md)
    found = {}
    for part in parts[1:]:
        head, _, body = part.partition('\n')
        head = head.strip()
        # strip leading numbering like "1.1 " or "Lesson 3: "
        clean = re.sub(r'^(lesson\s+)?[\d.]+\s*[:\-–]?\s*', '', head, flags=re.I).strip()
        for t in titles:
            if clean.lower() == t.lower() or head.lower() == t.lower():
                found[t] = body.strip()
    return found

def extract_terms(md):
    m = re.search(r'(?ims)^###\s+Key terms\s*$(.*?)(?=^###\s|\Z)', md)
    terms = []
    if m:
        for row in m.group(1).split('\n'):
            if re.match(r'^\s*\|.*\|\s*$', row) and not re.match(r'^\s*\|[\s:|-]+\|\s*$', row):
                cells = [c.strip() for c in row.strip().strip('|').split('|')]
                if len(cells) >= 2 and cells[0].lower() not in ('term', 'concept'):
                    terms.append({'term': re.sub(r'\*\*', '', cells[0]), 'def': re.sub(r'\*\*', '', cells[1])})
    return terms

def extract_questions(md):
    m = re.search(r'(?ims)^###\s+Check yourself\s*$(.*?)(?=^##\s|\Z)', md)
    qs = []
    if m:
        for item in re.split(r'(?m)^\s*\d+[.)]\s+', m.group(1))[1:]:
            item = ' '.join(item.split())
            am = re.search(r'\*\*Answer:\*\*\s*(.*)', item)
            if am:
                qs.append({'q': item[:am.start()].strip(), 'a': am.group(1).strip()})
            elif item:
                qs.append({'q': item, 'a': ''})
    return qs

modules, missing, total = [], [], 0
for mod in data['modules']:
    p = COURSE / 'full-text' / f"module-{mod['module']:02d}.md"
    titles = [l['title'] for l in mod['lessons']]
    # duplicate title (Wireless Networking) appears once per module file, fine
    found = split_lessons(p.read_text(), titles) if p.exists() else {}
    lessons = []
    for idx, l in enumerate(mod['lessons'], 1):
        body = found.get(l['title'])
        if body is None:
            missing.append(f"M{mod['module']}: {l['title']}"); body = ''
        body = re.sub(r'(?m)^\*\*Exam objective:\*\*.*$', '', body).strip()
        lessons.append({
            'id': f"m{mod['module']:02d}l{idx:02d}", 'title': l['title'],
            'objective': l['objective'], 'category': l['category'],
            'domain': int(l['objective'].split('.')[0]),
            'html': md_to_html(body), 'terms': extract_terms(body),
            'questions': extract_questions(body), 'words': len(body.split()),
        })
        total += 1
    modules.append({'module': mod['module'], 'name': mod['name'], 'lessons': lessons})

if missing:
    print('MISSING LESSONS:', *missing, sep='\n  '); sys.exit(1)
out = {'title': data['title'], 'domains': data['domains'], 'modules': modules, 'lessonCount': total}
(ROOT / 'data.js').write_text('window.COURSE = ' + json.dumps(out) + ';\n')
print(f"data.js written: {total} lessons, {sum(len(l['terms']) for m in modules for l in m['lessons'])} terms, "
      f"{sum(len(l['questions']) for m in modules for l in m['lessons'])} questions, "
      f"{sum(l['words'] for m in modules for l in m['lessons'])} lesson words")
