# Network+ Course Portal

Self-paced CompTIA Network+ (N10-009) study portal: 14 modules, 85 full written lessons,
flashcards, quizzes, timed practice, a 10-week study schedule, weak-spots tracking,
bookmarks, notes, and search. Progress saves in your browser (localStorage) with
JSON export/import.

**Live site:** https://darksolaire03.github.io/network-plus-course/

Original study material covering the N10-009 exam objectives. Not affiliated with
CompTIA; no CertMaster content, branding, or assets are used.

## Updating lesson content
Lesson text lives in the course markdown sources. Regenerate `data.js` with:

    python3 build-data.py

then commit and push. GitHub Pages serves `main` at the repo root.
