# Physiology Viva Study App — Design Draft & Specification

## 1. Executive Summary & Goals
Build a minimal, high-contrast, black-and-white web application for **Medical Physiology Professional Viva preparation** (SBMC First Prof), faithfully replicating the exact table and card structure of the official SBMC Physiology Board 1 and Board 2 examination PDFs.

Because model answers are currently being generated and curated in Google NotebookLM, the app provides **interactive blank dropdown accordions** for every question. As soon as answers are compiled, they can be directly slotted into the structured JSON without altering any UI components.

---

## 2. Source Data Structure (from Official PDFs)
- **Board 1 (`Physio Board 1 SBMC.pdf`)**:
  - 20 Examination Sets (Set 01 through Set 20).
  - Exactly 10 questions per set (Total: 200 questions).
  - Every question is allocated **5 Marks**.
  - Q1–Q9 cover fundamental physiology topics; Q10 includes clinical scenario vignettes with parts (a) and (b).
  - Columns strictly match the PDF: `Sl. No` | `Question` | `Mark`.

- **Board 2 (`Physio Board 2 SBMC (1).pdf`)**:
  - 22 Examination Sets (Set 01 through Set 21, plus Set 16B).
  - Exactly 10 questions per set (Total: 220 questions).
  - Columns strictly match: `Sl. No` | `Question` | `Mark`.

---

## 3. Critical User Journeys (CUJs)

### CUJ 1: Rapid Board & Set Navigation
- **User Action**: The student opens the app and toggles between **Board 1** (Cardio/Resp/GI/Blood/General) and **Board 2** (Renal/Endo/Repro/Nervous System/Special Senses) via a fixed bottom dock.
- **Card Selection**: The student clicks on any numbered set pill (`01` to `20`), or uses `← Prev` / `Next →` buttons, or hits the **Left/Right arrow keys** on their physical keyboard.
- **Result**: Instant set transition with active set indicator (e.g. `Set 03 / 20`) without page reload.

### CUJ 2: Active Recall & Dropdown Inspection
- **User Action**: The student reads the question and marks, tests their recall, then clicks the question row (or the `▼` / `▲` toggle indicator).
- **Result**: The row smoothly expands to reveal a clean markdown answer box. While awaiting NotebookLM outputs, it shows a clean placeholder:
  - *Answer*: *(Awaiting answer from Google NotebookLM)*
  - *Page Reference*: *(To be added from Blueprint Physiology)*
- **Expand / Collapse All**: A top controller button (`Expand All` / `Collapse All`) lets the student open or close all 10 questions on the current card with one click.

### CUJ 3: Seamless Content Ingestion
- **User Action**: When the student completes a chapter or set in NotebookLM, they paste the text or update `physiology_boards.json`.
- **Result**: The app immediately renders the answers with formatted typography, lists, and tables via `react-markdown` and `remark-gfm`.

---

## 4. UI/UX Architecture & Aesthetic Polish
- **Color Palette**: Pure minimalist high-contrast monochrome (clean white `#ffffff` paper cards, deep charcoal `#111827` borders/text, subtle gray `#f9fafb` table header and accent shading).
- **Layout & Typography**: Monospace / clean tabular fonts for question numbers (`01`–`10`) and marks (`5`), crisp serif/sans-serif body typography for questions and clinical scenarios.
- **Responsive Views**:
  - **Desktop**: 3-column structured exam table (`Sl. No`, `Question`, `Mark`).
  - **Mobile**: Responsive adaptive view ensuring zero horizontal overflow, sticky navigation controls, and finger-friendly tap targets (minimum 44px).

---

## 5. Potential Failure Modes & Mitigation Strategies
1. **Accidental answer spoiler**: If answers default to open, active recall is ruined.
   - *Mitigation*: All question accordions default to collapsed.
2. **Keyboard conflict**: Arrow keys triggering navigation while typing in a future search input.
   - *Mitigation*: Check `event.target.tagName !== 'INPUT'` before triggering keyboard navigation.
3. **Set 16 duplication in Board 2**: Page 16 and Page 17 both say "Set 16" in the original PDF.
   - *Mitigation*: Accurately index them as `Set 16` and `Set 16B` (or 16 Alternate) so no questions are skipped or overwritten.
4. **Complex markdown rendering**: NotebookLM often outputs markdown bolding, lists, and tables.
   - *Mitigation*: Integrated `react-markdown` and `remark-gfm` with tailored CSS so tables and lists render cleanly inside the dropdown answer container.
