import json
import re

with open('src/physiology_data.json', 'r', encoding='utf-8') as f:
    app_data = json.load(f)

with open('PhysioSolve.md', 'r', encoding='utf-8') as f:
    content = f.read()

lines = content.splitlines()

# 1. Audit chat residues & artifacts
chat_residues = []
residue_patterns = [
    r'standing by',
    r'say\s*["\']next["\']',
    r'#\s*you asked',
    r'start board',
    r'skip set',
    r'would you like to move on',
    r'here is the complete solution',
    r'here are the solutions',
    r'waiting for your instruction',
]

for idx, line in enumerate(lines):
    for pat in residue_patterns:
        if re.search(pat, line, re.IGNORECASE):
            chat_residues.append((idx + 1, pat, line.strip()))

# 2. Parse all questions and answers from PhysioSolve.md
parsed_solves = {} # (board_key, set_key, q_num) -> dict

re_set = re.compile(r'^###\s*(?:\*\*)?(?:Board\s*([12])\s*[-–:]\s*)?Set\s*(\d+[A-Za-z]?)(?:[^*#(]*\(([^)]+)\))?', re.IGNORECASE)
re_q = re.compile(r'^#{3,4}\s*(?:\*\*)?Question\s*(\d+):?(?:\*\*)?\s*(.*)', re.IGNORECASE)

current_board = "board1"
current_set = None

i = 0
while i < len(lines):
    line = lines[i]
    if 'start board 2' in line.lower() or 'board 2 - set' in line.lower():
        current_board = "board2"
        
    m_s = re_set.search(line)
    if m_s:
        b_num = m_s.group(1)
        s_num = m_s.group(2)
        extra = m_s.group(3) or ''
        b_key = f"board{b_num}" if b_num else current_board
        
        # normalize set key to match app_data ('01', '02', ... '16', '16B', etc.)
        if 'alternate' in extra.lower() or 'sheet 2' in extra.lower() or '16b' in extra.lower() or s_num.upper() == '16B':
            s_key = "16B"
        else:
            try:
                s_key = f"{int(s_num):02d}"
            except ValueError:
                s_key = s_num
            
        current_set = s_key
        i += 1
        continue
        
    m_q = re_q.search(line)
    if m_q and current_set:
        q_num = int(m_q.group(1))
        q_title = m_q.group(2).strip()
        current_q = q_num
        
        q_text = q_title
        j = i + 1
        while j < len(lines) and not re.match(r'^\s*\*{0,2}Answer:?\*{0,2}\s*$', lines[j].strip(), re.IGNORECASE):
            l_strip = lines[j].strip()
            if l_strip.startswith('**') and l_strip.endswith('**'):
                q_text += " " + l_strip.strip('* ')
            elif l_strip and not l_strip.startswith('---'):
                q_text += " " + l_strip
            j += 1
            
        # Skip the Answer header line if present
        if j < len(lines) and re.match(r'^\s*\*{0,2}Answer:?\*{0,2}\s*$', lines[j].strip(), re.IGNORECASE):
            j += 1
            
        ans_lines = []
        citation = ""
        while j < len(lines):
            l_str = lines[j]
            # Stop if new Set or new Question
            if re_set.search(l_str) or re_q.search(l_str):
                break
            if 'blueprint' in l_str.lower() or 'page reference' in l_str.lower():
                citation = l_str.strip()
            else:
                ans_lines.append(l_str)
            j += 1
            
        key = (current_board, current_set, current_q)
        ans_text = "\n".join(ans_lines).strip()
        # Clean trailing dividers
        ans_text = re.sub(r'\n---+\s*$', '', ans_text).strip()
        
        parsed_solves[key] = {
            "board": current_board,
            "set": current_set,
            "q_num": current_q,
            "q_text": q_text.strip(),
            "answer": ans_text,
            "citation": citation,
            "line_start": i + 1
        }
        i = j
        continue
    i += 1

print(f"Total solved questions parsed: {len(parsed_solves)}")

# 3. Check exact match against app_data
missing_in_solve = []
matched_count = 0

for b_key in ['board1', 'board2']:
    sets_dict = app_data[b_key]
    for s_key, s_obj in sets_dict.items():
        for q in s_obj['questions']:
            q_num = int(q['no'])
            key = (b_key, s_key, q_num)
            if key in parsed_solves:
                matched_count += 1
            else:
                missing_in_solve.append((b_key, s_key, q_num, q['text'].replace('\n', ' ')))

print(f"\n=== MATCH SUMMARY ===")
print(f"Total questions in syllabus: {420}")
print(f"Matched questions with answers in PhysioSolve.md: {matched_count}")
print(f"Missing questions: {len(missing_in_solve)}")

print("\n=== BREAKDOWN OF MISSING QUESTIONS ===")
missing_by_set = {}
for b_key, s_key, q_num, text in missing_in_solve:
    sk = f"{b_key.upper()} Set {s_key}"
    missing_by_set.setdefault(sk, []).append((q_num, text))

for sk, qs in missing_by_set.items():
    print(f"\n{sk} ({len(qs)} missing):")
    for q_num, text in qs:
        print(f"  Q{q_num}: {text[:70]}...")

print("\n=== CITATION AUDIT ===")
with_cite = [k for k, v in parsed_solves.items() if v['citation']]
print(f"Questions with explicit Blueprint citations: {len(with_cite)} / {len(parsed_solves)}")
# Check citations containing footnote numbers like [1, 2]
bracket_cites = [k for k, v in parsed_solves.items() if re.search(r'\[\d+(?:,\s*\d+)*\]', v['answer'])]
print(f"Questions containing inline NotebookLM citation brackets [1], [2], etc.: {len(bracket_cites)}")

# Check formatting quality (tables, LaTeX, bullet points)
tables_count = sum(1 for v in parsed_solves.values() if '|' in v['answer'] and '---' in v['answer'])
latex_count = sum(1 for v in parsed_solves.values() if '$$' in v['answer'] or '$' in v['answer'])
print(f"Answers containing Markdown tables: {tables_count}")
print(f"Answers containing LaTeX math / formulas ($ / $$): {latex_count}")

print(f"\n=== CHAT RESIDUE / ARTIFACTS COUNT: {len(chat_residues)} ===")
for r in chat_residues:
    print(f"  Line {r[0]:4d}: {r[2]}")
