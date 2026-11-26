import re
import json

def parse_board_dump(dump_path, board_name):
    with open(dump_path, 'r', encoding='utf-8') as f:
        text = f.read()
    pages = text.split('--- PAGE ')
    sets = {}
    
    for p_idx, page in enumerate(pages[1:], 1):
        lines = [l.strip() for l in page.split('\n') if l.strip()]
        if not lines:
            continue
        
        # Determine set number
        set_m = re.search(r'SET[:\s]+(\d+)', page, re.IGNORECASE)
        if not set_m:
            continue
        raw_set_num = int(set_m.group(1))
        set_key = str(raw_set_num).zfill(2)
        
        # If this set already exists (like page 16 & 17 in Board 2), handle collision
        if set_key in sets:
            set_key = f"{set_key}B"
            
        # Match lines like "1. Define ... 5"
        # We can split by lines that start with digit followed by dot or space
        # Or regex on \n(?=\d+\.\s+)
        # Remove page header up to "Sl. No Question Mark"
        body = page
        header_m = re.search(r'Sl\.\s*No\s+Question.*?\n', body, re.IGNORECASE)
        if header_m:
            body = body[header_m.end():]
            
        # Find all question splits
        # e.g., 1. What is ... 
        # or 10. A-37-years old ...
        items = re.split(r'\n(?=\s*\d+\.\s*)', '\n' + body)
        questions = []
        for item in items:
            item = item.strip()
            if not item:
                continue
            m = re.match(r'^(\d+)\.\s*(.*)', item, re.DOTALL)
            if not m:
                continue
            q_num = int(m.group(1))
            q_body = m.group(2).strip()
            # Remove trailing mark if present (e.g. 5 at end)
            q_body_clean = re.sub(r'\s+5\s*$', '', q_body).strip()
            # Collapse multiple spaces but preserve sub-bullet linebreaks
            lines = [l.strip() for l in q_body_clean.split('\n') if l.strip()]
            formatted_text = '\n'.join(lines)
            
            questions.append({
                'no': str(q_num).zfill(2),
                'text': formatted_text,
                'mark': 5,
                'answer': '', # Blank dropdown for user to fill from NotebookLM
                'pageRef': ''
            })
            
        sets[set_key] = {
            'board': board_name,
            'setNumber': set_key,
            'pageIndex': p_idx,
            'questions': questions
        }
    return sets

b1_sets = parse_board_dump('board1_dump.txt', 'Board 1')
b2_sets = parse_board_dump('board2_dump.txt', 'Board 2')

print(f"Board 1: {len(b1_sets)} sets parsed.")
for k, v in sorted(b1_sets.items()):
    print(f"  Set {k}: {len(v['questions'])} questions.")

print(f"Board 2: {len(b2_sets)} sets parsed.")
for k, v in sorted(b2_sets.items()):
    print(f"  Set {k}: {len(v['questions'])} questions.")

with open('physiology_boards.json', 'w', encoding='utf-8') as f:
    json.dump({'board1': b1_sets, 'board2': b2_sets}, f, indent=2, ensure_ascii=False)
print("Saved to physiology_boards.json")
