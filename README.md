# Network+ Course Portal

Self-paced CompTIA Network+ (N10-009) study portal: 14 modules, 85 full written lessons,
flashcards, a 900-question original MCQ bank, 36 PBQ-style scenario drills,
quizzes, timed practice exams (30/60/90, optional PBQ drills in the 90), speed drills
(subnetting sprint with live-generated questions, ports, standards, acronyms),
searchable cheat sheets (sections A–H), 14 guided Packet Tracer labs with
completion tracking, a 10-week study schedule, weak-spots tracking,
bookmarks, notes, and search. Progress saves in your browser (localStorage) with
JSON export/import.

**Live site:** https://darksolaire03.github.io/network-plus-course/

Original study material covering the N10-009 exam objectives. Not affiliated with
CompTIA; no CertMaster content, branding, or assets are used.

## Updating lesson content
Lesson text lives in the course markdown sources. Regenerate `data.js` with:

    python3 build-data.py

then commit and push. GitHub Pages serves `main` at the repo root.

## Updating the practice bank
Question fragments live in `bank/` (one JSON per domain-half, plus PBQ drills).
Regenerate `questions.js` and `pbq.js` with:

    python3 bank/merge_bank.py

## Updating study aids
Drill items, cheat sheets, and labs live in `../network-plus-course/study-aids/`
(`drills.json`, `cheat-sheets.md`, `packet-tracer-labs.md`). Regenerate
`drills.js` and `study-aids.js` with:

    python3 build-study-aids.py
