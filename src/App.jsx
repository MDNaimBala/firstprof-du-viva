import React, { useState, useEffect, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import boardsData from "./physiology_data.json";
import hierarchyData from "./physiology_hierarchy.json";
import biochemData from "./biochemistry_data.json";
import biochemHierarchyData from "./biochemistry_hierarchy.json";
import "./App.css";

// Organize chapters by Board / Paper:
// Board 1 -> Paper I (Chapters 1 to 5)
// Board 2 -> Paper II (Chapters 6 to 12)
const chaptersByBoard = {
  board1: hierarchyData.papers[0]?.chapters || [],
  board2: hierarchyData.papers[1]?.chapters || [],
};

const biochemChaptersByPaper = {
  board1: biochemHierarchyData.papers[0]?.chapters || [],
  board2: biochemHierarchyData.papers[1]?.chapters || [],
};

export default function App() {
  const [activeSubject, setActiveSubject] = useState("physiology"); // "physiology", "biochemistry"
  const [viewMode, setViewMode] = useState("sets"); // "sets" or "topics"
  const [currentBoard, setCurrentBoard] = useState("board1"); // "board1" or "board2"
  const [currentSetKey, setCurrentSetKey] = useState("01");
  const [currentChapterId, setCurrentChapterId] = useState("ch01");
  const [openQuestions, setOpenQuestions] = useState({});
  const [showCredits, setShowCredits] = useState(false);

  // -------------------- BIOCHEMISTRY MODE DATA --------------------
  const [biochemViewMode, setBiochemViewMode] = useState("sets"); // "sets" or "topics"
  const [biochemPaper, setBiochemPaper] = useState("board1"); // "board1" (Paper 1) or "board2" (Paper 2)
  const [biochemSetKey, setBiochemSetKey] = useState("01");
  const [biochemChapterId, setBiochemChapterId] = useState("bio_p1_ch01");
  const [biochemOpenQuestions, setBiochemOpenQuestions] = useState({});

  // Sets mode data
  const biochemSets = biochemData[biochemPaper] || biochemData["board1"];
  const biochemSetKeys = useMemo(() => {
    return Object.keys(biochemSets).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  }, [biochemSets]);

  const currentBiochemSet = biochemSets[biochemSetKey] || biochemSets[biochemSetKeys[0]] || { questions: [] };
  const currentBiochemQuestions = currentBiochemSet.questions || [];
  const currentBiochemIdx = biochemSetKeys.indexOf(biochemSetKey);

  // Topics mode data
  const activeBiochemChapters = biochemChaptersByPaper[biochemPaper] || [];
  
  const currentBiochemChapter = useMemo(() => {
    const found = activeBiochemChapters.find((c) => c.id === biochemChapterId);
    return found || activeBiochemChapters[0] || null;
  }, [activeBiochemChapters, biochemChapterId]);

  const currentBiochemChapterIdx = activeBiochemChapters.findIndex((c) => c.id === currentBiochemChapter?.id);

  const allBiochemTopicsQIds = useMemo(() => {
    if (biochemViewMode !== "topics" || !currentBiochemChapter) return [];
    const ids = [];
    currentBiochemChapter.subtopics.forEach((st) => {
      st.questions.forEach((q) => ids.push(q.id));
    });
    return ids;
  }, [biochemViewMode, currentBiochemChapter]);

  const toggleBiochemQuestion = (id) => {
    setBiochemOpenQuestions((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const activeBiochemQuestionIds =
    biochemViewMode === "sets"
      ? currentBiochemQuestions.map((q) => q.no)
      : allBiochemTopicsQIds;

  const allBiochemExpanded =
    activeBiochemQuestionIds.length > 0 &&
    activeBiochemQuestionIds.every((id) => biochemOpenQuestions[id]);

  const toggleBiochemExpandAll = () => {
    if (allBiochemExpanded) {
      setBiochemOpenQuestions({});
    } else {
      const nextOpen = {};
      activeBiochemQuestionIds.forEach((id) => {
        nextOpen[id] = true;
      });
      setBiochemOpenQuestions(nextOpen);
    }
  };

  const handleBiochemModeChange = (mode) => {
    setBiochemViewMode(mode);
    setBiochemOpenQuestions({});
  };

  const handleBiochemPaperChange = (paper) => {
    setBiochemPaper(paper);
    if (biochemViewMode === "sets") {
      setBiochemSetKey("01");
    } else {
      const firstChap = biochemChaptersByPaper[paper]?.[0];
      if (firstChap) setBiochemChapterId(firstChap.id);
    }
    setBiochemOpenQuestions({});
  };

  const handleBiochemSetChange = (key) => {
    setBiochemSetKey(key);
    setBiochemOpenQuestions({});
  };

  const handleBiochemChapterSelect = (chapId) => {
    setBiochemChapterId(chapId);
    setBiochemOpenQuestions({});
  };

  const handleBiochemPrev = () => {
    if (biochemViewMode === "sets") {
      if (currentBiochemIdx > 0) handleBiochemSetChange(biochemSetKeys[currentBiochemIdx - 1]);
    } else {
      if (currentBiochemChapterIdx > 0) {
        handleBiochemChapterSelect(activeBiochemChapters[currentBiochemChapterIdx - 1].id);
      }
    }
  };

  const handleBiochemNext = () => {
    if (biochemViewMode === "sets") {
      if (currentBiochemIdx < biochemSetKeys.length - 1) {
        handleBiochemSetChange(biochemSetKeys[currentBiochemIdx + 1]);
      }
    } else {
      if (currentBiochemChapterIdx < activeBiochemChapters.length - 1) {
        handleBiochemChapterSelect(activeBiochemChapters[currentBiochemChapterIdx + 1].id);
      }
    }
  };

  // -------------------- SETS MODE DATA --------------------
  const boardSets = boardsData[currentBoard] || boardsData["board1"];
  const setKeys = useMemo(() => {
    return Object.keys(boardSets).sort((a, b) => {
      const numA = parseInt(a, 10);
      const numB = parseInt(b, 10);
      if (numA === numB) return a.localeCompare(b);
      return numA - numB;
    });
  }, [boardSets]);

  const currentSetData = boardSets[currentSetKey] || boardSets[setKeys[0]] || { questions: [] };
  const currentSetQuestions = currentSetData.questions || [];
  const currentSetIdx = setKeys.indexOf(currentSetKey);

  // -------------------- TOPICS MODE DATA --------------------
  const activeBoardChapters = chaptersByBoard[currentBoard] || [];
  
  // Ensure active chapter belongs to current board
  const currentChapter = useMemo(() => {
    const found = activeBoardChapters.find((c) => c.id === currentChapterId);
    return found || activeBoardChapters[0] || null;
  }, [activeBoardChapters, currentChapterId]);

  const currentChapterIdx = activeBoardChapters.findIndex((c) => c.id === currentChapter?.id);

  const allTopicsQIds = useMemo(() => {
    if (viewMode !== "topics" || !currentChapter) return [];
    const ids = [];
    currentChapter.subtopics.forEach((st) => {
      st.questions.forEach((q) => ids.push(q.id));
    });
    return ids;
  }, [viewMode, currentChapter]);

  // -------------------- HANDLERS --------------------
  const handleModeChange = (mode) => {
    setViewMode(mode);
    setOpenQuestions({});
  };

  const handleBoardChange = (board) => {
    setCurrentBoard(board);
    if (viewMode === "sets") {
      setCurrentSetKey("01");
    } else {
      const firstChap = chaptersByBoard[board]?.[0];
      if (firstChap) setCurrentChapterId(firstChap.id);
    }
    setOpenQuestions({});
  };

  const handleSetChange = (key) => {
    setCurrentSetKey(key);
    setOpenQuestions({});
  };

  const handleChapterSelect = (chapId) => {
    setCurrentChapterId(chapId);
    setOpenQuestions({});
  };

  const handlePrev = () => {
    if (viewMode === "sets") {
      if (currentSetIdx > 0) handleSetChange(setKeys[currentSetIdx - 1]);
    } else {
      if (currentChapterIdx > 0) {
        handleChapterSelect(activeBoardChapters[currentChapterIdx - 1].id);
      }
    }
  };

  const handleNext = () => {
    if (viewMode === "sets") {
      if (currentSetIdx < setKeys.length - 1) handleSetChange(setKeys[currentSetIdx + 1]);
    } else {
      if (currentChapterIdx < activeBoardChapters.length - 1) {
        handleChapterSelect(activeBoardChapters[currentChapterIdx + 1].id);
      }
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA") return;
      if (activeSubject === "biochemistry") {
        if (e.key === "ArrowLeft") {
          if (biochemViewMode === "sets") {
            if (currentBiochemIdx > 0) handleBiochemSetChange(biochemSetKeys[currentBiochemIdx - 1]);
          } else {
            if (currentBiochemChapterIdx > 0) handleBiochemChapterSelect(activeBiochemChapters[currentBiochemChapterIdx - 1].id);
          }
        } else if (e.key === "ArrowRight") {
          if (biochemViewMode === "sets") {
            if (currentBiochemIdx < biochemSetKeys.length - 1) {
              handleBiochemSetChange(biochemSetKeys[currentBiochemIdx + 1]);
            }
          } else {
            if (currentBiochemChapterIdx < activeBiochemChapters.length - 1) {
              handleBiochemChapterSelect(activeBiochemChapters[currentBiochemChapterIdx + 1].id);
            }
          }
        }
        return;
      }
      if (e.key === "ArrowLeft") {
        if (viewMode === "sets") {
          if (currentSetIdx > 0) handleSetChange(setKeys[currentSetIdx - 1]);
        } else {
          if (currentChapterIdx > 0) handleChapterSelect(activeBoardChapters[currentChapterIdx - 1].id);
        }
      } else if (e.key === "ArrowRight") {
        if (viewMode === "sets") {
          if (currentSetIdx < setKeys.length - 1) handleSetChange(setKeys[currentSetIdx + 1]);
        } else {
          if (currentChapterIdx < activeBoardChapters.length - 1) {
            handleChapterSelect(activeBoardChapters[currentChapterIdx + 1].id);
          }
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeSubject,
    biochemViewMode,
    currentBiochemIdx,
    biochemSetKeys,
    currentBiochemChapterIdx,
    activeBiochemChapters,
    viewMode,
    currentSetIdx,
    setKeys,
    currentChapterIdx,
    activeBoardChapters,
  ]);

  const toggleQuestion = (id) => {
    setOpenQuestions((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Expand / Collapse all logic
  const activeQuestionIds =
    viewMode === "sets"
      ? currentSetQuestions.map((q) => q.no)
      : allTopicsQIds;

  const allExpanded =
    activeQuestionIds.length > 0 && activeQuestionIds.every((id) => openQuestions[id]);

  const toggleExpandAll = () => {
    if (allExpanded) {
      setOpenQuestions({});
    } else {
      const nextOpen = {};
      activeQuestionIds.forEach((id) => {
        nextOpen[id] = true;
      });
      setOpenQuestions(nextOpen);
    }
  };

  // Helper to format source without repeating Board 1 / Board 2
  const formatSource = (sourceStr) => {
    if (!sourceStr) return "";
    return sourceStr.replace(/^Board\s*\d+,\s*/i, "").trim();
  };

  return (
    <div className="page-container">
      {activeSubject === "physiology" ? (
        <>
          {/* Top Examination Controller */}
          <div className="exam-controller">
        {/* Row 1: Main Mode Switcher, Nav Buttons, Indicator, Expand All */}
        <div className="controller-row main-controls">
          <div className="mode-switcher-bar">
            <button
              className={`mode-btn ${viewMode === "sets" ? "active" : ""}`}
              onClick={() => handleModeChange("sets")}
            >
              Board Sets
            </button>
            <button
              className={`mode-btn ${viewMode === "topics" ? "active" : ""}`}
              onClick={() => handleModeChange("topics")}
              title="View questions arranged by topic hierarchy"
            >
              Topics
            </button>
          </div>

          <div className="nav-buttons">
            <button
              className="ctrl-btn"
              onClick={handlePrev}
              disabled={viewMode === "sets" ? currentSetIdx === 0 : currentChapterIdx === 0}
              title="Previous (Left Arrow)"
            >
              &larr; Prev
            </button>
            <button
              className="ctrl-btn"
              onClick={handleNext}
              disabled={
                viewMode === "sets"
                  ? currentSetIdx === setKeys.length - 1
                  : currentChapterIdx === activeBoardChapters.length - 1
              }
              title="Next (Right Arrow)"
            >
              Next &rarr;
            </button>
          </div>

          <div className="card-indicator">
            {viewMode === "sets" ? (
              <span>
                {currentBoard === "board1" ? "Board 1" : "Board 2"} • Set {currentSetKey} / {setKeys.length}
              </span>
            ) : (
              <span>
                {currentBoard === "board1" ? "Board 1" : "Board 2"} • Chapter {currentChapter?.chapterNumber} / 12
              </span>
            )}
          </div>

          <button
            className="ctrl-btn expand-all-btn"
            onClick={toggleExpandAll}
            title="Expand or collapse all answers"
          >
            {allExpanded ? "Collapse All" : "Expand All"}
          </button>
        </div>

        {/* Row 2: Secondary Selector (Board 1/2 Toggle + Set/Chapter list) */}
        <div className="card-selector-bar">
          <div className="sub-switcher-bar">
            <button
              className={`sub-btn ${currentBoard === "board1" ? "active" : ""}`}
              onClick={() => handleBoardChange("board1")}
            >
              Board 1
            </button>
            <button
              className={`sub-btn ${currentBoard === "board2" ? "active" : ""}`}
              onClick={() => handleBoardChange("board2")}
            >
              Board 2
            </button>
          </div>

          {viewMode === "sets" ? (
            <>
              <span className="selector-label">Set:</span>
              <div className="pill-grid">
                {setKeys.map((key) => {
                  const isActive = key === currentSetKey;
                  return (
                    <button
                      key={key}
                      className={`selector-item ${isActive ? "active" : ""}`}
                      onClick={() => handleSetChange(key)}
                    >
                      {key}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="selector-header">
                <span className="selector-label">Chapter:</span>
                <select
                  className="topic-dropdown"
                  value={currentChapter?.id || ""}
                  onChange={(e) => handleChapterSelect(e.target.value)}
                >
                  {activeBoardChapters.map((chap) => (
                    <option key={chap.id} value={chap.id}>
                      {chap.chapterNumber}. {chap.title} ({chap.totalQuestions} Qs)
                    </option>
                  ))}
                </select>
              </div>

              <div className="pill-grid">
                {activeBoardChapters.map((chap) => {
                  const isActive = chap.id === currentChapter?.id;
                  return (
                    <button
                      key={chap.id}
                      className={`selector-item ${isActive ? "active" : ""}`}
                      onClick={() => handleChapterSelect(chap.id)}
                      title={`${chap.chapterNumber}. ${chap.title} (${chap.totalQuestions} Qs)`}
                    >
                      {String(chap.chapterNumber).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Sheet Container */}
      <div className="card-sheet">
        {viewMode === "sets" ? (
          /* ==================== VIEW 1: OFFICIAL BOARD SETS ==================== */
          <div>
            <div className="sheet-header">
              <div className="board-badge">
                {currentBoard === "board1" ? "BOARD - 1" : "BOARD - 2"}
              </div>
              <div className="set-title">SET: {parseInt(currentSetKey, 10) || currentSetKey}</div>
            </div>

            <div className="card-subhead">
              <span>Physiology Professional Examination</span>
            </div>

            {/* Desktop Table */}
            <div className="desktop-view">
              <table className="soe-table">
                <thead>
                  <tr>
                    <th className="th-no">Sl. No</th>
                    <th className="th-question">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {currentSetQuestions.map((q) => {
                    const isOpen = !!openQuestions[q.no];
                    return (
                      <React.Fragment key={q.no}>
                        <tr
                          className={`q-row ${isOpen ? "active-row" : ""}`}
                          onClick={() => toggleQuestion(q.no)}
                          title="Click to toggle answer dropdown"
                        >
                          <td className="td-no">{parseInt(q.no, 10)}.</td>
                          <td className="td-question">
                            <div className="question-content">
                              <span className="question-text">{q.text}</span>
                              <span className={`toggle-icon ${isOpen ? "expanded" : ""}`}>
                                {isOpen ? "▲" : "▼"}
                              </span>
                            </div>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="dropdown-row">
                            <td className="td-no-blank"></td>
                            <td className="td-answer">
                              <div className="answer-box">
                                {q.answer ? (
                                  <div className="markdown-body">
                                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                      {q.answer}
                                    </ReactMarkdown>
                                  </div>
                                ) : (
                                  <div className="placeholder-note">
                                    <span>Awaiting Answer</span>
                                  </div>
                                )}
                                <div className="page-ref-box">
                                  <span className="page-ref-label">Guide Reference:</span>{" "}
                                  {q.pageRef || "Blueprint Physiology"}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Table */}
            <div className="mobile-view">
              <table className="mobile-exam-table">
                <thead>
                  <tr>
                    <th className="m-th-no">Sl.</th>
                    <th className="m-th-question">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {currentSetQuestions.map((q) => {
                    const isOpen = !!openQuestions[q.no];
                    return (
                      <React.Fragment key={q.no}>
                        <tr
                          className={`q-row ${isOpen ? "active-row" : ""}`}
                          onClick={() => toggleQuestion(q.no)}
                        >
                          <td className="mobile-q-no">{parseInt(q.no, 10)}.</td>
                          <td className="mobile-q-cell">
                            <div className="mobile-q-wrap">
                              <span className="mobile-q-text">{q.text}</span>
                              <span className="toggle-icon">{isOpen ? "▲" : "▼"}</span>
                            </div>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="mobile-ans-row">
                            <td colSpan={2}>
                              <div className="answer-box">
                                {q.answer ? (
                                  <div className="markdown-body">
                                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                      {q.answer}
                                    </ReactMarkdown>
                                  </div>
                                ) : (
                                  <div className="placeholder-note">
                                    <span>Awaiting Answer</span>
                                  </div>
                                )}
                                <div className="page-ref-box">
                                  <span className="page-ref-label">Guide Reference:</span>{" "}
                                  {q.pageRef || "Blueprint Physiology"}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* ==================== VIEW 2: TOPICS VIEW ==================== */
          <div className="topics-container">
            {currentChapter ? (
              <>
                <div className="sheet-header">
                  <div className="board-badge">
                    {currentBoard === "board1" ? "BOARD - 1 • TOPICS" : "BOARD - 2 • TOPICS"}
                  </div>
                  <div className="set-title">
                    Chapter {currentChapter.chapterNumber}: {currentChapter.title}
                  </div>
                </div>

                <div className="card-subhead">
                  <span>Topic Hierarchy</span>
                  <span>{currentChapter.totalQuestions} Questions</span>
                </div>

                {currentChapter.subtopics.map((subtopic, sIdx) => (
                  <div key={subtopic.title || sIdx} className="subtopic-card">
                    <div className="subtopic-header">
                      <span className="subtopic-title">{subtopic.title}</span>
                      <span className="subtopic-count">{subtopic.questions.length} Qs</span>
                    </div>

                    {/* Desktop View Table */}
                    <div className="desktop-view">
                      <table className="soe-table subtopic-table">
                        <thead>
                          <tr>
                            <th className="th-no">No.</th>
                            <th className="th-source">Source</th>
                            <th className="th-question">Question</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subtopic.questions.map((q) => {
                            const isOpen = !!openQuestions[q.id];
                            return (
                              <React.Fragment key={q.id}>
                                <tr
                                  className={`q-row ${isOpen ? "active-row" : ""}`}
                                  onClick={() => toggleQuestion(q.id)}
                                  title="Click to toggle answer dropdown"
                                >
                                  <td className="td-no">{q.subtopicQNum}.</td>
                                  <td className="td-source">
                                    <span className="source-ref">{formatSource(q.source)}</span>
                                  </td>
                                  <td className="td-question">
                                    <div className="question-content">
                                      <span className="question-text">{q.text}</span>
                                      <span className={`toggle-icon ${isOpen ? "expanded" : ""}`}>
                                        {isOpen ? "▲" : "▼"}
                                      </span>
                                    </div>
                                  </td>
                                </tr>

                                {isOpen && (
                                  <tr className="dropdown-row">
                                    <td className="td-no-blank" colSpan={2}></td>
                                    <td className="td-answer">
                                      <div className="answer-box">
                                                {q.answer ? (
                                          <div className="markdown-body">
                                            <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                              {q.answer}
                                            </ReactMarkdown>
                                          </div>
                                        ) : (
                                          <div className="placeholder-note">
                                            <span>
                                              Awaiting Answer
                                            </span>
                                          </div>
                                        )}
                                        <div className="page-ref-box">
                                          <span className="page-ref-label">Guide Reference:</span>{" "}
                                          {q.pageRef || "Blueprint Physiology"}
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile View Table */}
                    <div className="mobile-view">
                      <table className="mobile-exam-table">
                        <thead>
                          <tr>
                            <th className="m-th-no">No.</th>
                            <th className="m-th-question">Question</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subtopic.questions.map((q) => {
                            const isOpen = !!openQuestions[q.id];
                            return (
                              <React.Fragment key={q.id}>
                                <tr
                                  className={`q-row ${isOpen ? "active-row" : ""}`}
                                  onClick={() => toggleQuestion(q.id)}
                                >
                                  <td className="mobile-q-no">{q.subtopicQNum}.</td>
                                  <td className="mobile-q-cell">
                                    <div className="mobile-q-wrap">
                                      <div>
                                        <div className="mobile-q-text">{q.text}</div>
                                        <div className="mobile-source-tag">
                                          <span className="source-ref">{formatSource(q.source)}</span>
                                        </div>
                                      </div>
                                      <span className="toggle-icon">{isOpen ? "▲" : "▼"}</span>
                                    </div>
                                  </td>
                                </tr>

                                {isOpen && (
                                  <tr className="mobile-ans-row">
                                    <td colSpan={2}>
                                      <div className="answer-box">
                                                {q.answer ? (
                                          <div className="markdown-body">
                                            <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                              {q.answer}
                                            </ReactMarkdown>
                                          </div>
                                        ) : (
                                          <div className="placeholder-note">
                                            <span>
                                              Awaiting Answer
                                            </span>
                                          </div>
                                        )}
                                        <div className="page-ref-box">
                                          <span className="page-ref-label">Guide Reference:</span>{" "}
                                          {q.pageRef || "Blueprint Physiology"}
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div style={{ textAlign: "center", padding: "40px" }}>No chapters found.</div>
            )}
          </div>
        )}
      </div>
        </>
      ) : activeSubject === "biochemistry" ? (
        <>
          {/* Biochemistry Examination Controller */}
          <div className="exam-controller">
            {/* Row 1: Mode Switcher, Nav Buttons, Indicator, Expand All */}
            <div className="controller-row main-controls">
              <div className="mode-switcher-bar">
                <button
                  className={`mode-btn ${biochemViewMode === "sets" ? "active" : ""}`}
                  onClick={() => handleBiochemModeChange("sets")}
                >
                  Paper Sets
                </button>
                <button
                  className={`mode-btn ${biochemViewMode === "topics" ? "active" : ""}`}
                  onClick={() => handleBiochemModeChange("topics")}
                  title="View questions arranged by topic hierarchy"
                >
                  Topics
                </button>
              </div>

              <div className="nav-buttons">
                <button
                  className="ctrl-btn"
                  onClick={handleBiochemPrev}
                  disabled={
                    biochemViewMode === "sets"
                      ? currentBiochemIdx === 0
                      : currentBiochemChapterIdx === 0
                  }
                  title="Previous (Left Arrow)"
                >
                  &larr; Prev
                </button>
                <button
                  className="ctrl-btn"
                  onClick={handleBiochemNext}
                  disabled={
                    biochemViewMode === "sets"
                      ? currentBiochemIdx === biochemSetKeys.length - 1
                      : currentBiochemChapterIdx === activeBiochemChapters.length - 1
                  }
                  title="Next (Right Arrow)"
                >
                  Next &rarr;
                </button>
              </div>

              <div className="card-indicator">
                {biochemViewMode === "sets" ? (
                  <span>
                    {biochemPaper === "board1" ? "Paper 1" : "Paper 2"} • Set {biochemSetKey} / {biochemSetKeys.length}
                  </span>
                ) : (
                  <span>
                    {biochemPaper === "board1" ? "Paper 1" : "Paper 2"} • Chapter {currentBiochemChapterIdx + 1} / {activeBiochemChapters.length}
                  </span>
                )}
              </div>

              <button
                className="ctrl-btn expand-all-btn"
                onClick={toggleBiochemExpandAll}
                title="Expand or collapse all answers"
              >
                {allBiochemExpanded ? "Collapse All" : "Expand All"}
              </button>
            </div>

            {/* Row 2: Secondary Selector (Paper 1/2 Toggle + Set/Chapter list) */}
            <div className="card-selector-bar">
              <div className="sub-switcher-bar">
                <button
                  className={`sub-btn ${biochemPaper === "board1" ? "active" : ""}`}
                  onClick={() => handleBiochemPaperChange("board1")}
                >
                  Paper 1
                </button>
                <button
                  className={`sub-btn ${biochemPaper === "board2" ? "active" : ""}`}
                  onClick={() => handleBiochemPaperChange("board2")}
                >
                  Paper 2
                </button>
              </div>

              {biochemViewMode === "sets" ? (
                <>
                  <span className="selector-label">Set:</span>
                  <div className="pill-grid">
                    {biochemSetKeys.map((key) => {
                      const isActive = key === biochemSetKey;
                      return (
                        <button
                          key={key}
                          className={`selector-item ${isActive ? "active" : ""}`}
                          onClick={() => handleBiochemSetChange(key)}
                        >
                          {key}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  <span className="selector-label">Chapter:</span>
                  <select
                    className="topic-dropdown"
                    value={currentBiochemChapter?.id || ""}
                    onChange={(e) => handleBiochemChapterSelect(e.target.value)}
                  >
                    {activeBiochemChapters.map((chap) => (
                      <option key={chap.id} value={chap.id}>
                        {chap.chapterNumber.toString().padStart(2, "0")}. {chap.title} ({chap.totalQuestions} Qs)
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </div>

          {/* Biochemistry Examination Sheet: Sets or Topics */}
          {biochemViewMode === "sets" ? (
            <div className="card-sheet">
              <div className="sheet-header">
                <div className="board-badge">
                  BIOCHEMISTRY • {biochemPaper === "board1" ? "PAPER 1" : "PAPER 2"}
                </div>
                <div className="set-title">SET - {biochemSetKey}</div>
              </div>

              <div className="card-subhead">
                <span>Standard Oral Examination (SOE)</span>
                <span>{currentBiochemQuestions.length} Questions</span>
              </div>

              {/* Desktop Table */}
              <div className="desktop-view">
                <table className="soe-table">
                  <thead>
                    <tr>
                      <th className="th-no">Sl. No</th>
                      <th className="th-question">Question</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentBiochemQuestions.map((q) => {
                      const isOpen = !!biochemOpenQuestions[q.no];
                      return (
                        <React.Fragment key={q.no}>
                          <tr
                            className={`q-row ${isOpen ? "active-row" : ""}`}
                            onClick={() => toggleBiochemQuestion(q.no)}
                            title="Click to toggle answer dropdown"
                          >
                            <td className="td-no">{parseInt(q.no, 10)}.</td>
                            <td className="td-question">
                              <div className="question-content">
                                <span className="question-text">{q.text}</span>
                                <span className={`toggle-icon ${isOpen ? "expanded" : ""}`}>
                                  {isOpen ? "▲" : "▼"}
                                </span>
                              </div>
                            </td>
                          </tr>

                          {isOpen && (
                            <tr className="dropdown-row">
                              <td className="td-no-blank"></td>
                              <td className="td-answer">
                                <div className="answer-box">
                                  {q.answer ? (
                                    <div className="markdown-body">
                                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                        {q.answer}
                                      </ReactMarkdown>
                                    </div>
                                  ) : (
                                    <div className="placeholder-note">
                                      <span>Awaiting Answer</span>
                                    </div>
                                  )}
                                  <div className="page-ref-box">
                                    <span className="page-ref-label">Guide Reference:</span>{" "}
                                    {q.pageRef || "ABC of Biochemistry"}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Table */}
              <div className="mobile-view">
                <table className="mobile-exam-table">
                  <thead>
                    <tr>
                      <th className="m-th-no">Sl.</th>
                      <th className="m-th-question">Question</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentBiochemQuestions.map((q) => {
                      const isOpen = !!biochemOpenQuestions[q.no];
                      return (
                        <React.Fragment key={q.no}>
                          <tr
                            className={`q-row ${isOpen ? "active-row" : ""}`}
                            onClick={() => toggleBiochemQuestion(q.no)}
                          >
                            <td className="mobile-q-no">{parseInt(q.no, 10)}.</td>
                            <td className="mobile-q-cell">
                              <div className="mobile-q-wrap">
                                <span className="mobile-q-text">{q.text}</span>
                                <span className="toggle-icon">{isOpen ? "▲" : "▼"}</span>
                              </div>
                            </td>
                          </tr>

                          {isOpen && (
                            <tr className="mobile-ans-row">
                              <td colSpan={2}>
                                <div className="answer-box">
                                  {q.answer ? (
                                    <div className="markdown-body">
                                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                        {q.answer}
                                      </ReactMarkdown>
                                    </div>
                                  ) : (
                                    <div className="placeholder-note">
                                      <span>Awaiting Answer</span>
                                    </div>
                                  )}
                                  <div className="page-ref-box">
                                    <span className="page-ref-label">Guide Reference:</span>{" "}
                                    {q.pageRef || "ABC of Biochemistry"}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* ==================== BIOCHEMISTRY: TOPICS VIEW ==================== */
            <div className="topics-container">
              {currentBiochemChapter ? (
                <>
                  <div className="sheet-header">
                    <div className="board-badge">
                      BIOCHEMISTRY • {biochemPaper === "board1" ? "PAPER 1" : "PAPER 2"} • TOPICS
                    </div>
                    <div className="set-title">
                      Chapter {currentBiochemChapter.chapterNumber}: {currentBiochemChapter.title}
                    </div>
                  </div>

                  <div className="card-subhead">
                    <span>Topic Hierarchy</span>
                    <span>{currentBiochemChapter.totalQuestions} Questions</span>
                  </div>

                  {currentBiochemChapter.subtopics.map((subtopic, sIdx) => (
                    <div key={subtopic.title || sIdx} className="subtopic-card">
                      {subtopic.title !== "General" && (
                        <div className="subtopic-header">
                          <span className="subtopic-title">{subtopic.title}</span>
                          <span className="subtopic-count">{subtopic.questions.length} Qs</span>
                        </div>
                      )}

                      {/* Desktop View Table */}
                      <div className="desktop-view">
                        <table className="soe-table subtopic-table">
                          <thead>
                            <tr>
                              <th className="th-no">No.</th>
                              <th className="th-source">Source</th>
                              <th className="th-question">Question</th>
                            </tr>
                          </thead>
                          <tbody>
                            {subtopic.questions.map((q) => {
                              const isOpen = !!biochemOpenQuestions[q.id];
                              return (
                                <React.Fragment key={q.id}>
                                  <tr
                                    className={`q-row ${isOpen ? "active-row" : ""}`}
                                    onClick={() => toggleBiochemQuestion(q.id)}
                                    title="Click to toggle answer dropdown"
                                  >
                                    <td className="td-no">{q.subtopicQNum}.</td>
                                    <td className="td-source">
                                      <span className="source-ref">{q.source}</span>
                                    </td>
                                    <td className="td-question">
                                      <div className="question-content">
                                        <span className="question-text">{q.text}</span>
                                        <span className={`toggle-icon ${isOpen ? "expanded" : ""}`}>
                                          {isOpen ? "▲" : "▼"}
                                        </span>
                                      </div>
                                    </td>
                                  </tr>

                                  {isOpen && (
                                    <tr className="dropdown-row">
                                      <td className="td-no-blank" colSpan={2}></td>
                                      <td className="td-answer">
                                        <div className="answer-box">
                                          {q.answer ? (
                                            <div className="markdown-body">
                                              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                                {q.answer}
                                              </ReactMarkdown>
                                            </div>
                                          ) : (
                                            <div className="placeholder-note">
                                              <span>
                                                Awaiting Answer
                                              </span>
                                            </div>
                                          )}
                                          <div className="page-ref-box">
                                            <span className="page-ref-label">Guide Reference:</span>{" "}
                                            {q.pageRef || "ABC of Biochemistry"}
                                          </div>
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile View Table */}
                      <div className="mobile-view">
                        <table className="mobile-exam-table">
                          <thead>
                            <tr>
                              <th className="m-th-no">No.</th>
                              <th className="m-th-question">Question</th>
                            </tr>
                          </thead>
                          <tbody>
                            {subtopic.questions.map((q) => {
                              const isOpen = !!biochemOpenQuestions[q.id];
                              return (
                                <React.Fragment key={q.id}>
                                  <tr
                                    className={`q-row ${isOpen ? "active-row" : ""}`}
                                    onClick={() => toggleBiochemQuestion(q.id)}
                                  >
                                    <td className="mobile-q-no">{q.subtopicQNum}.</td>
                                    <td className="mobile-q-cell">
                                      <div className="mobile-q-wrap">
                                        <div>
                                          <div className="mobile-q-text">{q.text}</div>
                                          <div className="mobile-source-tag">
                                            <span className="source-ref">{q.source}</span>
                                          </div>
                                        </div>
                                        <span className="toggle-icon">{isOpen ? "▲" : "▼"}</span>
                                      </div>
                                    </td>
                                  </tr>

                                  {isOpen && (
                                    <tr className="mobile-ans-row">
                                      <td colSpan={2}>
                                        <div className="answer-box">
                                          {q.answer ? (
                                            <div className="markdown-body">
                                              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                                {q.answer}
                                              </ReactMarkdown>
                                            </div>
                                          ) : (
                                            <div className="placeholder-note">
                                              <span>
                                                Awaiting Answer
                                              </span>
                                            </div>
                                          )}
                                          <div className="page-ref-box">
                                            <span className="page-ref-label">Guide Reference:</span>{" "}
                                            {q.pageRef || "ABC of Biochemistry"}
                                          </div>
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </>
              ) : (
                <div style={{ textAlign: "center", padding: "40px" }}>No chapters found.</div>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="card-sheet placeholder-sheet">
          <div className="placeholder-center-line">
            Anatomy viva preparation coming soon.
          </div>
        </div>
      )}

      {/* Discreet Question Mark Trigger aligned with card sheet border */}
      <div className="credits-bottom-bar">
        <button
          className="credits-btn"
          onClick={() => setShowCredits(true)}
          title="Credits"
          aria-label="Credits"
        >
          ?
        </button>
      </div>

      {/* Minimalist Credits Modal Popover */}
      {showCredits && (
        <div className="credits-overlay" onClick={() => setShowCredits(false)}>
          <div className="credits-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="credits-modal-header-simple">
              <button
                className="credits-modal-close"
                onClick={() => setShowCredits(false)}
                title="Close"
              >
                &times;
              </button>
            </div>
            <div className="credits-modal-content">
              <p className="credit-line">
                by{" "}
                <a
                  href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="credit-author-link"
                >
                  Mohammad Naim
                </a>
              </p>
              <p className="credit-line-sub">
                using <strong>Google's NotebookLM</strong> with <strong>Blueprint Guide</strong> (Physiology) &amp; <strong>ABC Guide</strong> (Biochemistry)
              </p>
              <p className="credit-disclaimer">
                Answers were compiled using NotebookLM from the Blueprint Guide (for Physiology) and ABC Guide (for Biochemistry). Since they were generated with AI assistance, they are mistake-prone and may contain inaccuracies—please verify against standard textbooks.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Subject Navigation Dock */}
      <nav className="subject-nav-dock" aria-label="First Prof Subjects">
        <button
          className={`dock-btn ${activeSubject === "physiology" ? "active" : ""}`}
          onClick={() => setActiveSubject("physiology")}
        >
          Physiology
        </button>
        <button
          className={`dock-btn ${activeSubject === "biochemistry" ? "active" : ""}`}
          onClick={() => setActiveSubject("biochemistry")}
        >
          Biochemistry
        </button>
      </nav>
    </div>
  );
}
