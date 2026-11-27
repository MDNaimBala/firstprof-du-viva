import re
import json

with open("BiochemistryquestionsortedbynotebooklmV1.md", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Locate Paper 2 boundary
p2_idx = None
for i, l in enumerate(lines):
    if "Biochem Final SOE Paper II" in l:
        p2_idx = i
        break

print(f"Paper 1 lines: 0 to {p2_idx}")
print(f"Paper 2 lines: {p2_idx} to {len(lines)}")

def clean_question_text(raw_text):
    # Remove the **[Set X, Q.Y]** or [Set X, Q.Y] tag from the text since that is stored in source
    text = re.sub(r"\*\*\[Set\s+[^\]]+\]\*\*", "", raw_text)
    text = re.sub(r"\[Set\s+[^\]]+\]", "", text)
    text = re.sub(r"\[Unnumbered\s+[^\]]+\]", "", text)
    # Remove trailing citation brackets like [1], [2], [1-6], [43–52]
    text = re.sub(r"\[\d+(?:[\s–\-,]+\d+)*\]", "", text)
    # Strip leading bullet/asterisk
    text = re.sub(r"^\s*[\*\-•]\s*", "", text)
    # Strip whitespace
    text = text.strip()
    return text

def parse_section(section_lines, paper_name, id_prefix):
    chapters = []
    curr_chapter = None
    curr_subtopic = None
    
    for line in section_lines:
        line_str = line.strip()
        
        # Stop conditions for the end of sections
        if "Completeness Verification & Inventory" in line_str or "Rule Compliance Check" in line_str:
            break
        if line_str.startswith("📋 Whenever you are ready") or line_str.startswith("💡 We now have both"):
            break
            
        # Match Chapter Header: ### **01 Gate Way to Biochemistry**
        m_chap = re.match(r"^###\s+\*\*(\d+)\s+([^\*]+)\*\*", line_str)
        if m_chap:
            c_num = int(m_chap.group(1))
            c_title = m_chap.group(2).strip()
            c_title = re.sub(r"\[\d+(?:[\s–\-,]+\d+)*\]", "", c_title).strip()
            
            curr_chapter = {
                "id": f"{id_prefix}_ch{c_num:02d}",
                "chapterNumber": c_num,
                "title": c_title,
                "paper": paper_name,
                "subtopics": []
            }
            chapters.append(curr_chapter)
            curr_subtopic = {
                "title": "General",
                "questions": []
            }
            curr_chapter["subtopics"].append(curr_subtopic)
            continue
            
        # Match Subtopic Header (#### **A. Acid-Base...**)
        m_sub = re.match(r"^####\s+\*\*([^\*]+)\*\*", line_str)
        if m_sub and curr_chapter:
            s_title = m_sub.group(1).strip()
            s_title = re.sub(r"\[\d+(?:[\s–\-,]+\d+)*\]", "", s_title).strip()
            curr_subtopic = {
                "title": s_title,
                "questions": []
            }
            curr_chapter["subtopics"].append(curr_subtopic)
            continue
            
        # Match Question: starts with * or - and has [Set ...] or [Unnumbered ...]
        if (line_str.startswith("*") or line_str.startswith("-")) and ("[Set " in line_str or "[Unnumbered" in line_str):
            if not curr_chapter:
                continue
            if not curr_subtopic:
                curr_subtopic = {
                    "title": "General",
                    "questions": []
                }
                curr_chapter["subtopics"].append(curr_subtopic)
                
            # Extract source
            m_source = re.search(r"\[(Set\s+[^\]]+|Unnumbered\s+[^\]]+)\]", line_str)
            source_tag = m_source.group(1) if m_source else ""
            
            cleaned_text = clean_question_text(line_str)
            
            # Subtopic question num
            q_num = len(curr_subtopic["questions"]) + 1
            total_chap_qs = sum(len(st["questions"]) for st in curr_chapter["subtopics"]) + 1
            
            q_obj = {
                "id": f"{curr_chapter['id']}_q{total_chap_qs}",
                "subtopicQNum": q_num,
                "text": cleaned_text,
                "source": source_tag,
                "mark": 5,
                "answer": "",
                "pageRef": "ABC of Biochemistry"
            }
            curr_subtopic["questions"].append(q_obj)
            
    # Calculate totals
    for c in chapters:
        c["totalQuestions"] = sum(len(st["questions"]) for st in c["subtopics"])
        # Remove empty subtopics
        c["subtopics"] = [st for st in c["subtopics"] if len(st["questions"]) > 0]
        
    # Only retain chapters that actually have questions in this paper
    chapters = [c for c in chapters if c["totalQuestions"] > 0]
        
    return chapters

p1_chapters = parse_section(lines[:p2_idx], "PAPER I", "bio_p1")
p2_chapters = parse_section(lines[p2_idx:], "PAPER II", "bio_p2")

print(f"\nParsed Paper 1: {len(p1_chapters)} chapters, {sum(c['totalQuestions'] for c in p1_chapters)} total questions")
for c in p1_chapters:
    print(f"  Ch {c['chapterNumber']:02d}: {c['title']} ({c['totalQuestions']} Qs)")

print(f"\nParsed Paper 2: {len(p2_chapters)} chapters, {sum(c['totalQuestions'] for c in p2_chapters)} total questions")
for c in p2_chapters:
    print(f"  Ch {c['chapterNumber']:02d}: {c['title']} ({c['totalQuestions']} Qs)")

# Build the complete hierarchy JSON
hierarchy = {
    "papers": [
        {
            "paper": "PAPER I",
            "chapters": p1_chapters
        },
        {
            "paper": "PAPER II",
            "chapters": p2_chapters
        }
    ]
}

with open("src/biochemistry_hierarchy.json", "w", encoding="utf-8") as f:
    json.dump(hierarchy, f, indent=2, ensure_ascii=False)

print("\nSuccessfully generated src/biochemistry_hierarchy.json!")
