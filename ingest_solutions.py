import json
import re

def clean_answer_text(text):
    # Remove citation brackets like [1], [2, 3], [4-6], [10, 12, 14]
    cleaned = re.sub(r'\s*\[\s*\d+(?:\s*[-–,]\s*\d+)*\s*\]', '', text)
    # Fix trailing spaces before punctuation resulting from bracket removal
    cleaned = re.sub(r'\s+([.,;:!?)])', r'\1', cleaned)
    
    # Strip any trailing chat residue lines
    artifact_lines = [
        r'^\s*#+\s*you asked',
        r'^\s*#+\s*notebooklm response',
        r'^\s*Cover board \d+ set \d+',
        r'^\s*Here is the complete solution for',
        r'^\s*\*\s*\(Waiting for your instruction',
        r'^\s*\*\s*\(Standing by',
        r'^\s*\(Standing by',
        r'^\s*\(Waiting for your instruction',
        r'^\s*🎯\s*Would you like to move on',
        r'^\s*Would you like to move directly',
        r'^\s*start board \d+',
        r'^\s*skip set \d+',
        r'^\s*whats going on why failed',
        r'^\s*Why error',
        r'^\s*The previous delay was caused',
    ]
    
    lines = cleaned.splitlines()
    filtered_lines = []
    for line in lines:
        is_artifact = False
        for pat in artifact_lines:
            if re.search(pat, line, re.IGNORECASE):
                is_artifact = True
                break
        if not is_artifact:
            filtered_lines.append(line)
            
    res = "\n".join(filtered_lines).strip()
    # Strip trailing horizontal rules
    res = re.sub(r'\n---+\s*$', '', res).strip()
    return res

def clean_citation_text(citation):
    if not citation:
        return "Blueprint Physiology"
    # Remove bracket numbers like [35, 36]
    c = re.sub(r'\s*\[\s*\d+(?:\s*[-–,]\s*\d+)*\s*\]', '', citation)
    # Remove leading labels and stray bold markers
    c = re.sub(r'^(?:Guide\s*Book\s*Reference|Guide\s*Reference|Page\s*Reference|Blueprint|Ref)\s*:?\*?\*?\s*', '', c, flags=re.IGNORECASE)
    c = c.strip('* \t\r\n')
    if not c or c.lower() == 'blueprint':
        return "Blueprint Physiology"
    if 'blueprint' not in c.lower():
        c = f"Blueprint {c}"
    return c

def parse_physio_solve(md_path):
    with open(md_path, 'r', encoding='utf-8') as f:
        # Strip trailing newlines so joining with \n does not create double newlines
        lines = [l.rstrip('\r\n') for l in f.readlines()]
        
    re_set = re.compile(r'^###\s*(?:\*\*)?(?:Board\s*([12])\s*[-–:]\s*)?Set\s*(\d+[A-Za-z]?)(?:[^*#(]*\(([^)]+)\))?', re.IGNORECASE)
    re_q = re.compile(r'^#{3,4}\s*(?:\*\*)?Question\s*(\d+):?(?:\*\*)?\s*(.*)', re.IGNORECASE)
    
    artifact_stop_patterns = [
        r'^\s*#+\s*you asked',
        r'^\s*#+\s*notebooklm response',
        r'^\s*Cover board \d+',
        r'^\s*Cover next',
        r'^\s*Here is the complete solution for',
        r'^\s*Would you like to move directly',
        r'^\s*whats going on why failed',
        r'^\s*Why error',
        r'^\s*The previous delay was caused',
        r'^\s*\(Waiting for your instruction',
        r'^\s*\(Standing by',
        r'^\s*🎯',
        r'^\s*start board \d+',
        r'^\s*skip set \d+',
    ]
    
    current_board = "board1"
    current_set = None
    
    solutions = {} # (board_key, set_key, q_num) -> { 'answer': str, 'pageRef': str }
    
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
            
            j = i + 1
            while j < len(lines) and not re.match(r'^\s*\*{0,2}Answer:?\*{0,2}\s*$', lines[j].strip(), re.IGNORECASE):
                j += 1
                
            if j < len(lines) and re.match(r'^\s*\*{0,2}Answer:?\*{0,2}\s*$', lines[j].strip(), re.IGNORECASE):
                j += 1
                
            ans_lines = []
            citation = ""
            while j < len(lines):
                l_str = lines[j]
                
                # Check for stop conditions: next set, next question, or artifact stop patterns
                if re_set.search(l_str) or re_q.search(l_str):
                    break
                    
                is_stop_artifact = False
                for pat in artifact_stop_patterns:
                    if re.search(pat, l_str, re.IGNORECASE):
                        is_stop_artifact = True
                        break
                if is_stop_artifact:
                    break
                    
                if 'blueprint' in l_str.lower() or 'page reference' in l_str.lower() or 'concept guide' in l_str.lower():
                    citation = l_str
                else:
                    ans_lines.append(l_str)
                j += 1
                
            raw_answer = "\n".join(ans_lines)
            clean_ans = clean_answer_text(raw_answer)
            clean_cite = clean_citation_text(citation)
            
            key = (current_board, current_set, q_num)
            solutions[key] = {
                "answer": clean_ans,
                "pageRef": clean_cite
            }
            i = j
            continue
            
        i += 1
        
    return solutions

print("1. Parsing PhysioSolve.md cleanly...")
solves = parse_physio_solve('PhysioSolve.md')
print(f"Total parsed solutions: {len(solves)}")

# 2. Update src/physiology_data.json
print("\n2. Updating src/physiology_data.json...")
with open('src/physiology_data.json', 'r', encoding='utf-8') as f:
    board_data = json.load(f)

b1_updated = 0
b2_updated = 0

for b_key in ['board1', 'board2']:
    for s_key, s_obj in board_data[b_key].items():
        for q in s_obj['questions']:
            q_num = int(q['no'])
            key = (b_key, s_key, q_num)
            if key in solves:
                q['answer'] = solves[key]['answer']
                q['pageRef'] = solves[key]['pageRef']
                if b_key == 'board1':
                    b1_updated += 1
                else:
                    b2_updated += 1
            else:
                print(f"WARNING: Solution not found for {b_key} Set {s_key} Q{q_num}")

print(f"Board 1 questions updated: {b1_updated} / 200")
print(f"Board 2 questions updated: {b2_updated} / 220")

with open('src/physiology_data.json', 'w', encoding='utf-8') as f:
    json.dump(board_data, f, indent=2, ensure_ascii=False)
print("Saved updated src/physiology_data.json.")

# 3. Update src/physiology_hierarchy.json
print("\n3. Updating src/physiology_hierarchy.json...")
with open('src/physiology_hierarchy.json', 'r', encoding='utf-8') as f:
    h_data = json.load(f)

re_source = re.compile(r'Board\s*([12]),\s*Set\s*(\d+[A-Za-z]?),?\s*Q(\d+)', re.IGNORECASE)

hierarchy_updated = 0
hierarchy_missed = 0

for paper in h_data.get('papers', []):
    for chapter in paper.get('chapters', []):
        for subtopic in chapter.get('subtopics', []):
            for q in subtopic.get('questions', []):
                src = q.get('source', '')
                m = re_source.search(src)
                if m:
                    b_num = m.group(1)
                    s_raw = m.group(2)
                    q_num = int(m.group(3))
                    
                    b_key = f"board{b_num}"
                    if b_key == 'board2':
                        s_val = int(s_raw) if s_raw.isdigit() else 0
                        if s_val == 17:
                            s_key = '16B'
                        elif s_val >= 18:
                            s_key = f"{s_val - 1:02d}"
                        else:
                            s_key = f"{s_val:02d}"
                    else:
                        s_key = f"{int(s_raw):02d}"
                            
                    key = (b_key, s_key, q_num)
                    if key in solves:
                        q['answer'] = solves[key]['answer']
                        q['pageRef'] = solves[key]['pageRef']
                        hierarchy_updated += 1
                    else:
                        hierarchy_missed += 1
                        print(f"WARNING: No solution for hierarchy question {q.get('id')} with source '{src}'")
                else:
                    hierarchy_missed += 1
                    print(f"WARNING: Could not parse source '{src}' in hierarchy question {q.get('id')}")

print(f"Hierarchy questions updated: {hierarchy_updated} / 426 (missed: {hierarchy_missed})")

with open('src/physiology_hierarchy.json', 'w', encoding='utf-8') as f:
    json.dump(h_data, f, indent=2, ensure_ascii=False)
print("Saved updated src/physiology_hierarchy.json.")
