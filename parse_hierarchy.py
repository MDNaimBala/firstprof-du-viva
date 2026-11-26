import re
import json

def parse_md_hierarchy(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        text = f.read()

    lines = text.split('\n')
    
    papers = []
    current_paper = None
    current_chapter = None
    current_subtopic = None
    
    total_questions = 0

    for line in lines:
        line_clean = line.strip()
        if not line_clean:
            continue
            
        # Detect Paper
        # e.g., # **PAPER I** [3]
        paper_m = re.match(r'^#\s+\*{0,2}(PAPER\s+[I|V|X]+)\*{0,2}', line_clean, re.IGNORECASE)
        if paper_m:
            paper_name = paper_m.group(1).strip()
            current_paper = {
                'paper': paper_name,
                'chapters': []
            }
            papers.append(current_paper)
            current_chapter = None
            current_subtopic = None
            continue
            
        # Detect Chapter
        # e.g., ## **CHAPTER 1: GENERAL PHYSIOLOGY** [3]
        chap_m = re.match(r'^##\s+\*{0,2}CHAPTER\s+(\d+):\s*([^*]+?)\*{0,2}(?:\s*\[\d+\])?$', line_clean, re.IGNORECASE)
        if chap_m and current_paper is not None:
            chap_num = int(chap_m.group(1))
            chap_title = chap_m.group(2).strip().strip('*').strip()
            current_chapter = {
                'id': f"ch{chap_num:02d}",
                'chapterNumber': chap_num,
                'title': chap_title,
                'paper': current_paper['paper'],
                'subtopics': [],
                'totalQuestions': 0
            }
            current_paper['chapters'].append(current_chapter)
            current_subtopic = None
            continue
            
        # Detect Subtopic
        # e.g., ### **Extracellular Fluid - The "Internal Environment"** [3]
        sub_m = re.match(r'^###\s+\*{0,2}([^*]+?)\*{0,2}(?:\s*\[\d+\])?$', line_clean)
        if sub_m and current_chapter is not None:
            sub_title = sub_m.group(1).strip().strip('*').strip()
            current_subtopic = {
                'title': sub_title,
                'questions': []
            }
            current_chapter['subtopics'].append(current_subtopic)
            continue
            
        # Detect Question
        # e.g., 1. **What is melieu interior? Which one is called the internal environment and why? Differentiate between ECF and ICF.** — [Board 1, Set 2, Q1] [1]
        q_m = re.match(r'^(\d+)\.\s+\*{2}(.*?)\*{2}\s*[—\-–]+\s*\[(.*?)\](?:\s*\[\d+\])?', line_clean)
        if q_m and current_chapter is not None:
            # If no subtopic was defined yet (like in Chapter 7), create a default subtopic
            if current_subtopic is None:
                current_subtopic = {
                    'title': 'General Questions & Calculations',
                    'questions': []
                }
                current_chapter['subtopics'].append(current_subtopic)
                
            q_num = int(q_m.group(1))
            q_text = q_m.group(2).strip()
            source_raw = q_m.group(3).strip()
            
            q_id = f"q_{current_chapter['chapterNumber']}_{len(current_chapter['subtopics'])}_{q_num}"
            
            question_obj = {
                'id': q_id,
                'subtopicQNum': q_num,
                'text': q_text,
                'source': source_raw,
                'mark': 5,
                'answer': '',
                'pageRef': 'Blueprint Physiology'
            }
            current_subtopic['questions'].append(question_obj)
            current_chapter['totalQuestions'] += 1
            total_questions += 1

    return papers, total_questions

papers, total_q = parse_md_hierarchy('Physiology Board 1,2 Sorted to topics.md')
print(f"Total papers: {len(papers)}")
print(f"Total questions parsed: {total_q} / 426")

with open('src/physiology_hierarchy.json', 'w', encoding='utf-8') as f:
    json.dump({'papers': papers, 'totalQuestions': total_q}, f, indent=2, ensure_ascii=False)

print("Saved to src/physiology_hierarchy.json")
