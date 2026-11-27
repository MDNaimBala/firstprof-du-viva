import pypdf
import re
import json

def clean_text(t):
    t = re.sub(r'[ \t]+', ' ', t)
    return t.strip()

def parse_paper1():
    reader = pypdf.PdfReader('Biochem Final SOE Paper 1.pdf')
    sets_data = {}
    
    for page_idx, page in enumerate(reader.pages):
        set_num = page_idx + 1
        set_key = f"{set_num:02d}"
        
        text = page.extract_text()
        lines = [l.strip() for l in text.splitlines() if l.strip()]
        
        # filter headers
        table_lines = []
        for l in lines:
            if any(h in l.lower() for h in ['structured oral', 'subject: biochemistry', 'total marks:', 'time: 15']):
                continue
            if l.lower() in ['q.no', 'q. no', 'q. no.', 'questions', 'marks', 'cognitive', 'domain', 'domains', 'cognitive domain']:
                continue
            if re.match(r'^(?:[RUACPE]\s*)+$', l, re.IGNORECASE):
                continue
            table_lines.append(l)
            
        questions = {}
        for q_target in range(1, 11):
            # Find line where question q_target starts
            # Match formats: "1 a)", "1. a)", "1) a)", "1  A 40-year", "5 5. a)", "10", "10."
            start_idx = None
            rem_text = ""
            
            pat = rf'^(?:Q\.?\s*(?:No\.?)?\s*)?{q_target}(?:\s+{q_target})?[\.\)]?\s*(.*)'
            for idx, l in enumerate(table_lines):
                m = re.match(pat, l, re.IGNORECASE)
                if m:
                    # check if not just a mark
                    rem = m.group(1).strip()
                    if not rem:
                        if idx + 1 < len(table_lines) and (table_lines[idx+1] == '.' or re.match(r'^[a-zA-Z]', table_lines[idx+1])):
                            start_idx = idx
                            # if next line is just '.', skip it
                            if table_lines[idx+1] == '.':
                                rem_text = ""
                                start_idx = idx + 1
                            break
                    else:
                        if not re.match(r'^(?:\d+(?:\.\d+)?\s*)+$', rem):
                            start_idx = idx
                            rem_text = rem
                            break
                            
            if start_idx is not None:
                # Find end_idx (start of q_target + 1 or end)
                end_idx = len(table_lines)
                if q_target < 10:
                    next_target = q_target + 1
                    next_pat = rf'^(?:Q\.?\s*(?:No\.?)?\s*)?{next_target}(?:\s+{next_target})?[\.\)]?\s*(.*)'
                    for idx in range(start_idx + 1, len(table_lines)):
                        m_next = re.match(next_pat, table_lines[idx], re.IGNORECASE)
                        if m_next:
                            n_rem = m_next.group(1).strip()
                            if not n_rem:
                                if idx + 1 < len(table_lines) and (table_lines[idx+1] == '.' or re.match(r'^[a-zA-Z]', table_lines[idx+1])):
                                    end_idx = idx
                                    break
                            else:
                                if not re.match(r'^(?:\d+(?:\.\d+)?\s*)+$', n_rem):
                                    end_idx = idx
                                    break
                                    
                # Accumulate lines
                q_body = [rem_text] if rem_text else []
                for k in range(start_idx + 1, end_idx):
                    cur_l = table_lines[k]
                    if cur_l == '.':
                        continue
                    if re.match(r'^(?:\d+(?:\.\d+)?\s*)+$', cur_l):
                        continue
                    if re.match(r'^(?:[RUACPE]\s*)+$', cur_l, re.IGNORECASE):
                        continue
                    q_body.append(cur_l)
                    
                questions[q_target] = clean_text("\n".join(q_body))
                
        # Build question objects
        q_list = []
        for q_num in range(1, 11):
            q_text = questions.get(q_num, "")
            q_list.append({
                "no": f"{q_num:02d}",
                "text": q_text,
                "mark": 5,
                "answer": "",
                "pageRef": "ABC of Biochemistry"
            })
            
        sets_data[set_key] = {
            "board": "Paper 1",
            "setNumber": set_key,
            "pageIndex": page_idx + 1,
            "questions": q_list
        }
        
    return sets_data

def parse_paper2():
    reader = pypdf.PdfReader('Biochem Final SOE Paper II.pdf')
    sets_data = {}
    
    # We parse pages 0 to 24 (25 pages total; page 25 is empty)
    for page_idx in range(25):
        page = reader.pages[page_idx]
        text = page.extract_text()
        lines = [l.strip() for l in text.splitlines() if l.strip()]
        
        # Determine Set Number
        set_num = page_idx + 1
        for l in lines[:6]:
            m = re.search(r'(?:^|\b)(?:Set|SET)\s*[-–:]?\s*(\d+[A-Za-z]?)', l, re.IGNORECASE)
            if m:
                try:
                    set_num = int(m.group(1))
                except ValueError:
                    pass
                break
                
        for l in lines[:3]:
            m_same = re.match(r'^(\d{1,2})\)\s*(?:Same as|SOE)', l, re.IGNORECASE)
            if m_same:
                try:
                    set_num = int(m_same.group(1))
                except ValueError:
                    pass
                break
                
        set_key = f"{set_num:02d}"
        
        # Special handling for Page 25 which contains Set 15
        if page_idx == 24 and set_num == 15:
            # Set 15 has 1. \n 2. \n text1 \n text2
            # Let's extract manually for 100% precision
            questions = {
                1: "Name the water soluble vitamins with their active form.",
                2: "State the functions and deficiency disorders of iron & iodine.",
                3: "a) Define plasma clearance.\nb) Which renal function is evaluated by the estimation of plasma clearance?\nc) Sometimes CCr is more than GFR - Why?",
                4: "a) Define diuresis.\nb) Differentiate between glomerular filtrate and urine.",
                5: "a) Define nucleoside, nucleotide & nucleic acid with examples.\nb) Differentiate between DNA and RNA.",
                6: "BMR is 1800 kcal/day - How much total energy is required for a pregnant woman?",
                7: "a) What is karyotype? What will be karyotypes of adult male, female, Turner's syndrome, & Down syndrome?\nb) Define nucleoside, nucleotide & nucleic acid with examples.",
                8: "Define gene. ApoB gene produces both apoB48 and apoB100 proteins. Explain why it occurs.",
                9: "A 10-year old female child presented with swollen gums that bleeds on touch. She also complains of epistaxis.\na) What is your probable clinical condition?\nb) Mention the cause of this disease.\nc) What is the biochemical basis of these features?",
                10: "A 50-year old lady admitted in the hospital with the history of severe diarrhoea for last two days. Her investigation report showed: pH = 7.32, S. HCO3- = 18 mmol/L, PCO2 = 30 mmHg.\na) Comment on the above 3 parameters.\nb) Mention the type of the acid-base disorder.\nc) Explain compensation and correction of this disorder."
            }
        else:
            table_lines = []
            for l in lines:
                if any(h in l.lower() for h in ['structured oral', 'subject: biochemistry', 'total marks:', 'time: 15']):
                    continue
                if l.lower() in ['q.', 'no.', 'questions', 'marks', 'cognitive', 'domain', 'domains', 'cognitiv', 'cognitive domain']:
                    continue
                if re.match(r'^(?:[RUACPE]\s*)+$', l, re.IGNORECASE):
                    continue
                table_lines.append(l)
                
            questions = {}
            for q_target in range(1, 11):
                start_idx = None
                rem_text = ""
                
                pat = rf'^(?:Q\.?\s*(?:No\.?)?\s*)?{q_target}(?:\s+{q_target})?[\.\)]?\s*(.*)'
                for idx, l in enumerate(table_lines):
                    m = re.match(pat, l, re.IGNORECASE)
                    if m:
                        rem = m.group(1).strip()
                        if not rem:
                            if idx + 1 < len(table_lines) and (table_lines[idx+1] == '.' or re.match(r'^[a-zA-Z]', table_lines[idx+1])):
                                start_idx = idx
                                if table_lines[idx+1] == '.':
                                    start_idx = idx + 1
                                break
                        else:
                            if not re.match(r'^(?:\d+(?:\.\d+)?\s*)+$', rem):
                                start_idx = idx
                                rem_text = rem
                                break
                                
                if start_idx is not None:
                    end_idx = len(table_lines)
                    if q_target < 10:
                        next_target = q_target + 1
                        next_pat = rf'^(?:Q\.?\s*(?:No\.?)?\s*)?{next_target}(?:\s+{next_target})?[\.\)]?\s*(.*)'
                        for idx in range(start_idx + 1, len(table_lines)):
                            m_next = re.match(next_pat, table_lines[idx], re.IGNORECASE)
                            if m_next:
                                n_rem = m_next.group(1).strip()
                                if not n_rem:
                                    if idx + 1 < len(table_lines) and (table_lines[idx+1] == '.' or re.match(r'^[a-zA-Z]', table_lines[idx+1])):
                                        end_idx = idx
                                        break
                                else:
                                    if not re.match(r'^(?:\d+(?:\.\d+)?\s*)+$', n_rem):
                                        end_idx = idx
                                        break
                                        
                    q_body = [rem_text] if rem_text else []
                    for k in range(start_idx + 1, end_idx):
                        cur_l = table_lines[k]
                        if cur_l == '.':
                            continue
                        if re.match(r'^(?:\d+(?:\.\d+)?\s*)+$', cur_l):
                            continue
                        if re.match(r'^(?:[RUACPE]\s*)+$', cur_l, re.IGNORECASE):
                            continue
                        q_body.append(cur_l)
                        
                    questions[q_target] = clean_text("\n".join(q_body))
                    
        # If Set 25 says SAME AS SET 9, fill Q9 and Q10 from Set 9 if missing
        if set_num == 25:
            if 9 not in questions or not questions[9]:
                # will fill from set 9 after
                pass
                
        q_list = []
        for q_num in range(1, 11):
            q_text = questions.get(q_num, "")
            q_list.append({
                "no": f"{q_num:02d}",
                "text": q_text,
                "mark": 5,
                "answer": "",
                "pageRef": "ABC of Biochemistry"
            })
            
        sets_data[set_key] = {
            "board": "Paper 2",
            "setNumber": set_key,
            "pageIndex": page_idx + 1,
            "questions": q_list
        }
        
    # Link Set 25 Q9 & Q10 from Set 9 if needed
    if '25' in sets_data and '09' in sets_data:
        if not sets_data['25']['questions'][8]['text']:
            sets_data['25']['questions'][8]['text'] = sets_data['09']['questions'][8]['text']
        if not sets_data['25']['questions'][9]['text']:
            sets_data['25']['questions'][9]['text'] = sets_data['09']['questions'][9]['text']
            
    return sets_data

print("Parsing Biochemistry Paper 1...")
p1_data = parse_paper1()
print("Parsing Biochemistry Paper 2...")
p2_data = parse_paper2()

# Validate all sets have 10 non-empty questions
for p_name, p_dict in [("Paper 1", p1_data), ("Paper 2", p2_data)]:
    print(f"\nValidating {p_name} ({len(p_dict)} sets):")
    for s_key, s_obj in sorted(p_dict.items()):
        empty_qs = [q['no'] for q in s_obj['questions'] if not q['text']]
        if empty_qs:
            print(f"  Set {s_key} has EMPTY questions: {empty_qs}")
        else:
            print(f"  Set {s_key}: OK (10/10 questions)")

biochem_full = {
    "board1": p1_data,
    "board2": p2_data
}

with open('src/biochemistry_data.json', 'w', encoding='utf-8') as f:
    json.dump(biochem_full, f, indent=2, ensure_ascii=False)
print("\nSuccessfully written to src/biochemistry_data.json!")
