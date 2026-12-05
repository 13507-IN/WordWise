"use client";

import {
  ArrowRight,
  Award,
  BadgeCheck,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  ExternalLink,
  Flame,
  Languages,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AudioSpeakerButton } from "@/components/audio-speaker-button";
import type { QuestionHints } from "@/lib/question-hints";
import { resolveLanguageCode, speakText, stopSpeaking } from "@/lib/speech";

export type MasteryStatus = "due" | "new" | "mastered";

export type PracticeMode = "smart" | "mistakes" | "unseen" | "sprint" | "saved";

export type PracticeQuestionData = {
  id: string;
  skill: string;
  difficulty: number;
  prompt: string;
  context: string;
  hints?: QuestionHints;
  correctOptionId?: string | null;
  correctOptionLabel?: string | null;
  explanation?: string;
  sourceLabel?: string;
  isOfficial?: boolean;
  masteryStatus: MasteryStatus;
  attemptCount: number;
  correctCount: number;
  streak: number;
  lastAttemptedAt: number;
  options: { id: string; label: string; text: string }[];
};

type Feedback = {
  isCorrect: boolean;
  explanation: string;
  correctAnswer: { id: string; label: string } | null;
  mastery?: {
    status: MasteryStatus;
    attemptCount: number;
    correctCount: number;
    streak: number;
  };
};

type SessionAnswerRecord = {
  questionId: string;
  skill: string;
  selectedId: string;
  isCorrect: boolean;
  elapsedSeconds: number;
  feedback: Feedback;
};

const DIFFICULTY_LABELS: Record<number, string> = {
  1: "Foundational",
  2: "Standard",
  3: "Challenging",
};

function formatClock(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function buildQueue(
  questions: PracticeQuestionData[],
  mode: PracticeMode,
  bookmarkedSet: Set<string>,
): PracticeQuestionData[] {
  const priorityOrder: Record<MasteryStatus, number> = { due: 0, new: 1, mastered: 2 };
  const sorted = [...questions].sort((a, b) => {
    const pDiff = priorityOrder[a.masteryStatus] - priorityOrder[b.masteryStatus];
    if (pDiff !== 0) return pDiff;
    if (a.masteryStatus === "due") {
      const aRatio = a.attemptCount ? a.correctCount / a.attemptCount : 0;
      const bRatio = b.attemptCount ? b.correctCount / b.attemptCount : 0;
      if (aRatio !== bRatio) return aRatio - bRatio;
      return b.lastAttemptedAt - a.lastAttemptedAt;
    }
    if (a.masteryStatus === "new") return a.difficulty - b.difficulty;
    return a.lastAttemptedAt - b.lastAttemptedAt;
  });

  if (mode === "mistakes") return sorted.filter((q) => q.masteryStatus === "due");
  if (mode === "unseen") return sorted.filter((q) => q.masteryStatus === "new");
  if (mode === "sprint") return sorted.slice(0, 10);
  if (mode === "saved") return sorted.filter((q) => bookmarkedSet.has(q.id));
  return sorted;
}

const LOCAL_PREF_EVENT = "fluentio-practice-pref-change";

function emitLocalPrefChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LOCAL_PREF_EVENT));
  }
}

function subscribeLocalPref(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(LOCAL_PREF_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCAL_PREF_EVENT, callback);
  };
}

export function PracticeSession({
  questions,
  skillLabels,
  examCode,
  examName,
  levelCode,
  officialSourceUrl,
  initialMode = "smart",
  storageScope = "default",
}: {
  questions: PracticeQuestionData[];
  skillLabels: Record<string, string>;
  examCode?: string;
  examName?: string;
  levelCode?: string;
  officialSourceUrl?: string;
  initialMode?: PracticeMode;
  storageScope?: string;
}) {
  const bookmarkKey = `fluentio_bookmarks_${storageScope}`;
  const autoAudioKey = "fluentio_practice_auto_audio";

  const rawBookmarks = useSyncExternalStore(
    subscribeLocalPref,
    () => {
      try {
        return localStorage.getItem(bookmarkKey) ?? "[]";
      } catch {
        return "[]";
      }
    },
    () => "[]",
  );

  const autoAudio = useSyncExternalStore(
    subscribeLocalPref,
    () => {
      try {
        return localStorage.getItem(autoAudioKey) === "true";
      } catch {
        return false;
      }
    },
    () => false,
  );

  const bookmarkedIds = useMemo(() => {
    try {
      const parsed = JSON.parse(rawBookmarks);
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [];
    }
  }, [rawBookmarks]);

  const bookmarkedSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);

  // Live mastery state per question (starts from server snapshot, updates immediately on submit)
  const [questionMap, setQuestionMap] = useState<Map<string, PracticeQuestionData>>(() => {
    const map = new Map<string, PracticeQuestionData>();
    for (const q of questions) map.set(q.id, q);
    return map;
  });

  const livePool = useMemo(() => Array.from(questionMap.values()), [questionMap]);

  const [mode, setMode] = useState<PracticeMode>(initialMode);
  const [lockedQueueIds, setLockedQueueIds] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState("");
  const [sessionAnswers, setSessionAnswers] = useState<Record<string, SessionAnswerRecord>>({});
  const [hintTierByQuestion, setHintTierByQuestion] = useState<Record<string, 0 | 1 | 2 | 3>>({});
  const [sessionFinished, setSessionFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [elapsedState, setElapsedState] = useState<{ questionId: string; seconds: number }>({
    questionId: "",
    seconds: 0,
  });

  const questionStartedAt = useRef<number | null>(null);
  const lastSpokenQuestionId = useRef<string | null>(null);

  const queue = useMemo(() => {
    if (lockedQueueIds) {
      return lockedQueueIds
        .map((id) => questionMap.get(id))
        .filter((q): q is PracticeQuestionData => Boolean(q));
    }
    return buildQueue(livePool, mode, bookmarkedSet);
  }, [bookmarkedSet, livePool, lockedQueueIds, mode, questionMap]);

  const question = queue[index];
  const currentRecord = question ? sessionAnswers[question.id] : undefined;
  const feedback = currentRecord?.feedback ?? null;
  const currentHintTier: 0 | 1 | 2 | 3 = question ? (hintTierByQuestion[question.id] ?? 0) : 0;
  const activeSelectedId = currentRecord?.selectedId ?? selectedId;
  const elapsedTick = question && elapsedState.questionId === question.id ? elapsedState.seconds : 0;

  const setHintTierForCurrent = useCallback(
    (tier: 0 | 1 | 2 | 3) => {
      if (!question) return;
      setHintTierByQuestion((prev) => ({ ...prev, [question.id]: tier }));
    },
    [question],
  );

  // Live per-question timer (no synchronous setState inside effect)
  useEffect(() => {
    if (!question || feedback || sessionFinished) return;
    const activeQuestionId = question.id;
    questionStartedAt.current = Date.now();
    const interval = window.setInterval(() => {
      const started = questionStartedAt.current ?? Date.now();
      const secs = Math.max(0, Math.floor((Date.now() - started) / 1000));
      setElapsedState({ questionId: activeQuestionId, seconds: secs });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [question, feedback, sessionFinished]);

  // Auto-pronounce prompt when moving to an unanswered question if enabled
  useEffect(() => {
    if (!autoAudio || !question || feedback || sessionFinished) return;
    if (lastSpokenQuestionId.current === question.id) return;
    lastSpokenQuestionId.current = question.id;
    const lang = resolveLanguageCode(examCode, question.prompt);
    const timer = window.setTimeout(() => {
      speakText(question.prompt, { lang });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [autoAudio, question, feedback, sessionFinished, examCode]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const toggleAutoAudio = useCallback(() => {
    try {
      const next = !autoAudio;
      localStorage.setItem(autoAudioKey, String(next));
      emitLocalPrefChange();
      if (!next) {
        stopSpeaking();
      } else if (question && !feedback) {
        const lang = resolveLanguageCode(examCode, question.prompt);
        speakText(question.prompt, { lang });
      }
    } catch {
      // Ignore storage errors
    }
  }, [autoAudio, autoAudioKey, examCode, feedback, question]);

  const toggleBookmark = useCallback(
    (questionId: string) => {
      try {
        const nextSet = new Set(bookmarkedSet);
        if (nextSet.has(questionId)) {
          nextSet.delete(questionId);
        } else {
          nextSet.add(questionId);
        }
        localStorage.setItem(bookmarkKey, JSON.stringify(Array.from(nextSet)));
        emitLocalPrefChange();
      } catch {
        // Ignore storage errors
      }
    },
    [bookmarkKey, bookmarkedSet],
  );

  const switchMode = useCallback(
    (nextMode: PracticeMode, customQueue?: PracticeQuestionData[]) => {
      stopSpeaking();
      setMode(nextMode);
      setLockedQueueIds(customQueue ? customQueue.map((q) => q.id) : null);
      setIndex(0);
      setSelectedId("");
      setSessionAnswers({});
      setHintTierByQuestion({});
      setSessionFinished(false);
      setError("");
      setElapsedState({ questionId: "", seconds: 0 });
      lastSpokenQuestionId.current = null;
    },
    [],
  );

  const moveTo = useCallback(
    (nextIndex: number) => {
      stopSpeaking();
      if (nextIndex < 0 || nextIndex >= queue.length) return;
      const nextQuestion = queue[nextIndex];
      setIndex(nextIndex);
      setSelectedId("");
      setError("");
      setElapsedState({ questionId: nextQuestion?.id ?? "", seconds: 0 });
      questionStartedAt.current = Date.now();
    },
    [queue],
  );

  const applyAttemptResult = useCallback(
    (
      targetQuestion: PracticeQuestionData,
      chosenId: string,
      elapsedSeconds: number,
      result: Feedback,
      currentIds: string[],
    ) => {
      // Lock active queue order so the answered question remains stable in view
      setLockedQueueIds((prev) => prev ?? currentIds);

      setSessionAnswers((prev) => ({
        ...prev,
        [targetQuestion.id]: {
          questionId: targetQuestion.id,
          skill: targetQuestion.skill,
          selectedId: chosenId,
          isCorrect: result.isCorrect,
          elapsedSeconds,
          feedback: result,
        },
      }));

      setQuestionMap((prev) => {
        const next = new Map(prev);
        const current = next.get(targetQuestion.id);
        if (current) {
          next.set(targetQuestion.id, {
            ...current,
            masteryStatus: result.mastery?.status ?? (result.isCorrect ? "mastered" : "due"),
            attemptCount: result.mastery?.attemptCount ?? current.attemptCount + 1,
            correctCount: result.mastery?.correctCount ?? current.correctCount + (result.isCorrect ? 1 : 0),
            streak: result.mastery?.streak ?? (result.isCorrect ? current.streak + 1 : 0),
            lastAttemptedAt: Date.now(),
          });
        }
        return next;
      });
    },
    [],
  );

  const submit = useCallback(async () => {
    if (!question || !selectedId || feedback || busy) return;
    const started = questionStartedAt.current ?? Date.now();
    const elapsedSeconds = Math.max(1, Math.floor((Date.now() - started) / 1000));
    const currentIds = queue.map((q) => q.id);
    const chosenId = selectedId;
    setError("");

    // Fast path: 0ms instant grading using SSR answer metadata + non-blocking background persistence
    if (question.correctOptionId) {
      const isCorrect = chosenId === question.correctOptionId;
      const instantFeedback: Feedback = {
        isCorrect,
        explanation: question.explanation ?? "",
        correctAnswer: {
          id: question.correctOptionId,
          label: question.correctOptionLabel ?? "",
        },
      };

      applyAttemptResult(question, chosenId, elapsedSeconds, instantFeedback, currentIds);

      // Persist asynchronously in background with keepalive so Next/Enter stays instantaneous
      void fetch("/api/practice/attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          questionId: question.id,
          selectedOptionId: chosenId,
          elapsedSeconds,
        }),
      })
        .then(async (response) => {
          if (!response.ok) {
            const payload = (await response.json().catch(() => ({}))) as { error?: string };
            setError(payload.error ?? "Answer checked locally, but could not sync to your history.");
          }
        })
        .catch(() => {
          setError("Answer checked locally, but could not sync to your history.");
        });
      return;
    }

    // Fallback blocking API path if answer key is absent
    setBusy(true);
    try {
      const response = await fetch("/api/practice/attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          selectedOptionId: chosenId,
          elapsedSeconds,
        }),
      });
      const result = (await response.json()) as Feedback & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Your answer could not be saved.");
      applyAttemptResult(question, chosenId, elapsedSeconds, result, currentIds);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Your answer could not be saved.");
    } finally {
      setBusy(false);
    }
  }, [applyAttemptResult, busy, feedback, question, queue, selectedId]);

  // Keyboard shortcuts for high-speed study on desktop
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (sessionFinished || !question) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      const key = event.key.toLowerCase();

      // 1-4 or A-D to choose answer
      if (!feedback && !busy) {
        const keyMap: Record<string, number> = {
          "1": 0,
          a: 0,
          "2": 1,
          b: 1,
          "3": 2,
          c: 2,
          "4": 3,
          d: 3,
        };
        if (key in keyMap) {
          const opt = question.options[keyMap[key]];
          if (opt) {
            event.preventDefault();
            setSelectedId(opt.id);
          }
          return;
        }
      }

      // Enter: check answer or advance
      if (event.key === "Enter") {
        const insideSecondaryControl = Boolean(
          target?.closest("a, .audio-pronounce-btn, .practice-bookmark-btn, .practice-mode-pill"),
        );
        if (insideSecondaryControl) return;

        if (!feedback && selectedId && !busy) {
          event.preventDefault();
          void submit();
          return;
        }
        if (feedback) {
          event.preventDefault();
          if (index < queue.length - 1) {
            moveTo(index + 1);
          } else {
            stopSpeaking();
            setSessionFinished(true);
          }
          return;
        }
      }

      // L: listen to question pronunciation
      if (key === "l") {
        event.preventDefault();
        const lang = resolveLanguageCode(examCode, question.prompt);
        speakText(question.prompt, { lang });
        return;
      }

      // F: flag / bookmark question
      if (key === "f") {
        event.preventDefault();
        toggleBookmark(question.id);
        return;
      }

      // H: cycle progressive hints (0 -> 1 -> 2 -> 3 -> 0)
      if (key === "h") {
        event.preventDefault();
        const nextTier = ((currentHintTier + 1) % 4) as 0 | 1 | 2 | 3;
        setHintTierForCurrent(nextTier);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [busy, currentHintTier, examCode, feedback, index, moveTo, question, queue.length, selectedId, sessionFinished, setHintTierForCurrent, submit, toggleBookmark]);

  // Aggregate counts & live session metrics
  const poolStats = useMemo(() => {
    let due = 0;
    let unseen = 0;
    let mastered = 0;
    for (const q of livePool) {
      if (q.masteryStatus === "due") due += 1;
      else if (q.masteryStatus === "new") unseen += 1;
      else mastered += 1;
    }
    return { total: livePool.length, due, unseen, mastered };
  }, [livePool]);

  const sessionStats = useMemo(() => {
    const records = queue
      .map((q) => sessionAnswers[q.id])
      .filter((r): r is SessionAnswerRecord => Boolean(r));
    const answeredCount = records.length;
    const correctCount = records.filter((r) => r.isCorrect).length;
    const accuracy = answeredCount ? Math.round((correctCount / answeredCount) * 100) : null;
    const totalSeconds = records.reduce((sum, r) => sum + r.elapsedSeconds, 0);
    const avgSeconds = answeredCount ? Math.round(totalSeconds / answeredCount) : null;

    let bestStreak = 0;
    let running = 0;
    for (const q of queue) {
      const rec = sessionAnswers[q.id];
      if (!rec) continue;
      if (rec.isCorrect) {
        running += 1;
        bestStreak = Math.max(bestStreak, running);
      } else {
        running = 0;
      }
    }
    const currentStreak = running;

    const skillBreakdown = new Map<string, { correct: number; total: number }>();
    for (const rec of records) {
      const entry = skillBreakdown.get(rec.skill) ?? { correct: 0, total: 0 };
      entry.total += 1;
      if (rec.isCorrect) entry.correct += 1;
      skillBreakdown.set(rec.skill, entry);
    }

    const missedQuestions = queue.filter((q) => {
      const rec = sessionAnswers[q.id];
      return rec && !rec.isCorrect;
    });

    return {
      answeredCount,
      correctCount,
      accuracy,
      totalSeconds,
      avgSeconds,
      currentStreak,
      bestStreak,
      missedQuestions,
      skillBreakdown: Array.from(skillBreakdown.entries()),
    };
  }, [queue, sessionAnswers]);

  const masteryPct = poolStats.total ? Math.round((poolStats.mastered / poolStats.total) * 100) : 0;

  if (!questions.length) {
    return (
      <section className="practice-card practice-empty">
        <CircleHelp aria-hidden="true" />
        <h2>No questions published for this selection yet</h2>
        <p>New original practice items will appear here as the question bank grows.</p>
      </section>
    );
  }

  return (
    <div className="practice-workspace">
      {/* Study Mode Selector & Efficiency Toolbar */}
      <div className="practice-mode-bar">
        <div className="practice-mode-pills" role="tablist" aria-label="Practice modes">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "smart"}
            className={`practice-mode-pill${mode === "smart" ? " active" : ""}`}
            onClick={() => switchMode("smart")}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Smart Queue</span>
            <span className="mode-count">{poolStats.total}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "mistakes"}
            className={`practice-mode-pill${mode === "mistakes" ? " active" : ""}`}
            onClick={() => switchMode("mistakes")}
          >
            <Target size={14} aria-hidden="true" />
            <span>Mistake Drill</span>
            <span className={`mode-count${poolStats.due > 0 ? " is-alert" : ""}`}>{poolStats.due}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "unseen"}
            className={`practice-mode-pill${mode === "unseen" ? " active" : ""}`}
            onClick={() => switchMode("unseen")}
          >
            <span>Fresh Only</span>
            <span className="mode-count">{poolStats.unseen}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "sprint"}
            className={`practice-mode-pill${mode === "sprint" ? " active" : ""}`}
            onClick={() => switchMode("sprint")}
          >
            <Zap size={14} aria-hidden="true" />
            <span>10-Q Sprint</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "saved"}
            className={`practice-mode-pill${mode === "saved" ? " active" : ""}`}
            onClick={() => switchMode("saved")}
          >
            <Bookmark size={14} aria-hidden="true" />
            <span>Flagged</span>
            <span className="mode-count">{bookmarkedIds.length}</span>
          </button>
        </div>

        <div className="practice-toolbar-right">
          <button
            type="button"
            className={`practice-auto-audio-btn${autoAudio ? " is-on" : ""}`}
            onClick={toggleAutoAudio}
            aria-pressed={autoAudio}
            title="Automatically pronounce each question when it appears"
          >
            {autoAudio ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
            <span>Auto-audio {autoAudio ? "On" : "Off"}</span>
          </button>
        </div>
      </div>

      {/* Pool Mastery + Live Session Telemetry */}
      <div className="practice-telemetry-strip">
        <div className="telemetry-stat">
          <span className="telemetry-label">Pool mastery</span>
          <strong>{poolStats.mastered}/{poolStats.total} ({masteryPct}%)</strong>
        </div>

        <div className="telemetry-stat">
          <span className="telemetry-label">Session accuracy</span>
          <strong>
            {sessionStats.answeredCount
              ? `${sessionStats.correctCount}/${sessionStats.answeredCount} (${sessionStats.accuracy}%)`
              : "—"}
          </strong>
        </div>

        <div className="telemetry-stat">
          <span className="telemetry-label">Avg pace</span>
          <strong>{sessionStats.avgSeconds !== null ? `${sessionStats.avgSeconds}s / q` : "—"}</strong>
        </div>

        {sessionStats.currentStreak >= 2 && (
          <div className="telemetry-streak-badge">
            <Flame size={14} aria-hidden="true" />
            <span>{sessionStats.currentStreak} streak</span>
          </div>
        )}
      </div>

      {/* Empty Mode Handling */}
      {queue.length === 0 ? (
        <section className="practice-card practice-empty">
          <Award aria-hidden="true" size={28} />
          <h2>
            {mode === "mistakes"
              ? "Zero pending mistakes!"
              : mode === "unseen"
                ? "You have seen every question in this filter!"
                : "No flagged questions yet"}
          </h2>
          <p>
            {mode === "mistakes"
              ? "Your mistake review queue is completely clear. Keep momentum going with fresh questions or spaced review."
              : mode === "unseen"
                ? "Switch to Smart Queue to refresh mastered concepts via spaced repetition, or try a timed Mock Exam."
                : "Tap the bookmark icon on any question card while practicing to save tricky items here."}
          </p>
          <div className="practice-empty-actions">
            <button type="button" className="button" onClick={() => switchMode("smart")}>
              Open Smart Queue
            </button>
            {poolStats.unseen > 0 && mode !== "unseen" && (
              <button type="button" className="button button-secondary" onClick={() => switchMode("unseen")}>
                Practice Fresh Only ({poolStats.unseen})
              </button>
            )}
          </div>
        </section>
      ) : sessionFinished ? (
        /* Session Efficiency Summary */
        <section className="practice-card practice-summary-card" aria-label="Session summary">
          <div className="practice-summary-head">
            <div className="practice-summary-icon">
              <Award size={24} aria-hidden="true" />
            </div>
            <div>
              <p className="eyebrow">{examName ?? "Practice"} {levelCode ? `· ${levelCode}` : ""}</p>
              <h2>Session efficiency summary</h2>
              <p className="practice-summary-sub">
                You completed {sessionStats.answeredCount} of {queue.length} questions in this session.
              </p>
            </div>
          </div>

          <div className="practice-summary-grid">
            <div className="summary-metric">
              <span>Accuracy</span>
              <strong>{sessionStats.accuracy !== null ? `${sessionStats.accuracy}%` : "—"}</strong>
              <small>{sessionStats.correctCount} of {sessionStats.answeredCount} correct</small>
            </div>
            <div className="summary-metric">
              <span>Average pace</span>
              <strong>{sessionStats.avgSeconds !== null ? `${sessionStats.avgSeconds}s` : "—"}</strong>
              <small>Total time {formatClock(sessionStats.totalSeconds)}</small>
            </div>
            <div className="summary-metric">
              <span>Best streak</span>
              <strong>{sessionStats.bestStreak}</strong>
              <small>consecutive answers</small>
            </div>
            <div className="summary-metric">
              <span>Overall mastery</span>
              <strong>{masteryPct}%</strong>
              <small>{poolStats.due} remaining for review</small>
            </div>
          </div>

          {sessionStats.skillBreakdown.length > 0 && (
            <div className="summary-skill-breakdown">
              <h3>Breakdown by skill</h3>
              <div className="summary-skill-list">
                {sessionStats.skillBreakdown.map(([skillKey, stats]) => {
                  const pct = Math.round((stats.correct / stats.total) * 100);
                  return (
                    <div className="summary-skill-row" key={skillKey}>
                      <span>{skillLabels[skillKey] ?? skillKey}</span>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <strong className="num">{stats.correct}/{stats.total} ({pct}%)</strong>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="practice-summary-actions">
            {sessionStats.missedQuestions.length > 0 && (
              <button
                type="button"
                className="button"
                onClick={() => switchMode("mistakes", sessionStats.missedQuestions)}
              >
                <Target size={16} aria-hidden="true" />
                <span>Drill {sessionStats.missedQuestions.length} missed question{sessionStats.missedQuestions.length === 1 ? "" : "s"}</span>
              </button>
            )}

            <button
              type="button"
              className={sessionStats.missedQuestions.length > 0 ? "button button-secondary" : "button"}
              onClick={() => switchMode(mode === "sprint" ? "sprint" : "smart")}
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>{mode === "sprint" ? "Start next 10-Q Sprint" : "Continue Smart Queue"}</span>
            </button>

            <Link className="button button-secondary" href="/mocks">
              Try a mock exam <ArrowRight size={15} />
            </Link>

            <Link className="text-link" href="/dashboard">
              Back to Overview
            </Link>
          </div>
        </section>
      ) : (
        /* Active Practice Card */
        <section className="practice-card" aria-label="Practice question">
          {/* Segmented Progress Strip */}
          <div className="practice-progress-strip" aria-label="Session progress">
            {queue.length <= 25 ? (
              <div className="practice-step-dots">
                {queue.map((q, idx) => {
                  const rec = sessionAnswers[q.id];
                  const stateClass = rec
                    ? rec.isCorrect
                      ? " is-correct"
                      : " is-incorrect"
                    : "";
                  const currentClass = idx === index ? " is-current" : "";
                  return (
                    <button
                      key={q.id}
                      type="button"
                      className={`practice-step-dot${stateClass}${currentClass}`}
                      onClick={() => moveTo(idx)}
                      aria-label={`Jump to question ${idx + 1}`}
                      title={`Question ${idx + 1}`}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${Math.round(((index + (feedback ? 1 : 0)) / queue.length) * 100)}%` }}
                />
              </div>
            )}
          </div>

          <div className="practice-card-top">
            <div className="practice-badges">
              <span className="skill-pill">{skillLabels[question.skill] ?? question.skill}</span>
              <span className="difficulty-pill">
                {DIFFICULTY_LABELS[question.difficulty] ?? `Level ${question.difficulty}`}
              </span>
              {(() => {
                const liveQ = questionMap.get(question.id) ?? question;
                if (liveQ.masteryStatus === "due") {
                  return <span className="mastery-pill is-due">Needs review</span>;
                }
                if (liveQ.masteryStatus === "mastered") {
                  return (
                    <span className="mastery-pill is-mastered">
                      Mastered{liveQ.streak > 1 ? ` · ${liveQ.streak}×` : ""}
                    </span>
                  );
                }
                return <span className="mastery-pill is-new">New</span>;
              })()}
            </div>

            <div className="practice-card-meta-right">
              <span className="practice-timer" title="Time on this question">
                <Clock3 size={13} aria-hidden="true" />
                <span>{formatClock(currentRecord ? currentRecord.elapsedSeconds : elapsedTick)}</span>
              </span>
              <span className="practice-counter">{index + 1} / {queue.length}</span>
              <button
                type="button"
                className={`practice-bookmark-btn${bookmarkedSet.has(question.id) ? " is-saved" : ""}`}
                onClick={() => toggleBookmark(question.id)}
                aria-label={bookmarkedSet.has(question.id) ? "Remove question flag" : "Flag question for review"}
                title={bookmarkedSet.has(question.id) ? "Flagged (press F to unflag)" : "Flag for review (press F)"}
              >
                <Bookmark size={15} fill={bookmarkedSet.has(question.id) ? "currentColor" : "none"} aria-hidden="true" />
              </button>
            </div>
          </div>

          {question.context && (
            <div className="question-context-wrapper">
              <div className="question-context">{question.context}</div>
              {currentHintTier >= 3 && question.hints?.contextTranslation && (
                <p className="question-context-english">{question.hints.contextTranslation}</p>
              )}
              <div className="question-context-audio">
                <AudioSpeakerButton
                  text={question.context}
                  lang={examCode}
                  variant="pill"
                  size="xs"
                  label="Listen to context"
                  title="Listen to full passage pronunciation"
                />
              </div>
            </div>
          )}

          <div className="practice-prompt-wrapper">
            <div className="practice-prompt-text-col">
              <h2 className="practice-prompt">{question.prompt}</h2>
              {currentHintTier >= 3 && question.hints?.translation && (
                <p className="practice-prompt-english">{question.hints.translation}</p>
              )}
            </div>
            <AudioSpeakerButton
              text={question.prompt}
              lang={examCode}
              variant="pill"
              size="sm"
              label="Listen"
              title="Listen to native pronunciation (Shortcut: L)"
            />
          </div>

          {question.hints && (
            <div className="practice-hint-zone" aria-label="Study hints and English translation">
              <div className="practice-hint-buttons">
                <button
                  type="button"
                  className={`practice-hint-btn${currentHintTier >= 1 ? " is-active" : ""}`}
                  onClick={() => setHintTierForCurrent(currentHintTier === 1 ? 0 : 1)}
                  aria-pressed={currentHintTier >= 1}
                >
                  <Lightbulb size={13} aria-hidden="true" />
                  <span>Hint 1 · Tough words</span>
                </button>

                <button
                  type="button"
                  className={`practice-hint-btn${currentHintTier >= 2 ? " is-active" : ""}`}
                  onClick={() => setHintTierForCurrent(currentHintTier === 2 ? 1 : 2)}
                  aria-pressed={currentHintTier >= 2}
                >
                  <Lightbulb size={13} aria-hidden="true" />
                  <span>Hint 2 · More words</span>
                </button>

                <button
                  type="button"
                  className={`practice-hint-btn is-translate${currentHintTier >= 3 ? " is-active" : ""}`}
                  onClick={() => setHintTierForCurrent(currentHintTier >= 3 ? 0 : 3)}
                  aria-pressed={currentHintTier >= 3}
                >
                  <Languages size={13} aria-hidden="true" />
                  <span>{currentHintTier >= 3 ? "Hide English" : "Full English help"}</span>
                </button>
              </div>

              {currentHintTier >= 1 && (question.hints.hint1.length > 0 || (currentHintTier >= 2 && question.hints.hint2.length > 0)) && (
                <div className="practice-hint-panel" role="region" aria-label="Word hints">
                  <div className="practice-hint-group">
                    <span className="practice-hint-group-label">Hint 1 · Key words</span>
                    <div className="practice-hint-chips">
                      {question.hints.hint1.map((item, idx) => (
                        <span className="practice-hint-chip" key={`h1-${idx}`}>
                          <strong>{item.term}</strong>
                          <span>— {item.meaning}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {currentHintTier >= 2 && question.hints.hint2.length > 0 && (
                    <div className="practice-hint-group">
                      <span className="practice-hint-group-label">Hint 2 · More words &amp; structure</span>
                      <div className="practice-hint-chips">
                        {question.hints.hint2.map((item, idx) => (
                          <span className="practice-hint-chip is-tier2" key={`h2-${idx}`}>
                            <strong>{item.term}</strong>
                            <span>— {item.meaning}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="practice-options">
            {question.options.map((option) => {
              const isSelected = activeSelectedId === option.id;
              const isCorrect = feedback?.correctAnswer?.id === option.id;
              const isWrongSelection = Boolean(feedback && isSelected && !feedback.isCorrect);
              return (
                <button
                  className={`practice-option${isSelected ? " selected" : ""}${isCorrect ? " correct" : ""}${isWrongSelection ? " incorrect" : ""}`}
                  key={option.id}
                  type="button"
                  disabled={Boolean(feedback) || busy}
                  onClick={() => {
                    setSelectedId(option.id);
                  }}
                >
                  <span className="option-label">{option.label}</span>
                  <span className="option-text">{option.text}</span>
                  <AudioSpeakerButton
                    text={option.text}
                    lang={examCode}
                    variant="subtle"
                    size="xs"
                    title={`Hear "${option.text}" pronounced`}
                  />
                  {isCorrect && <Check aria-label="Correct answer" size={18} />}
                  {isWrongSelection && <X aria-label="Your answer" size={18} />}
                </button>
              );
            })}
          </div>

          {feedback && (
            <div className={`answer-feedback${feedback.isCorrect ? " is-correct" : " is-incorrect"}`} role="status">
              <div className="answer-feedback-head">
                <strong>
                  {feedback.isCorrect ? "Correct" : "Review this one"}
                  {currentRecord ? ` · ${currentRecord.elapsedSeconds}s` : ""}
                </strong>
                <div className="answer-feedback-tools">
                  {feedback.explanation && (
                    <AudioSpeakerButton
                      text={feedback.explanation}
                      lang={examCode}
                      variant="subtle"
                      size="xs"
                      label="Listen"
                      title="Listen to explanation"
                    />
                  )}
                  <Link
                    href={`/tutor?prompt=${encodeURIComponent(
                      `Explain this ${skillLabels[question.skill] ?? question.skill} question:\n"${question.prompt}"${
                        question.context ? `\nContext: ${question.context}` : ""
                      }\nCorrect answer: ${feedback.correctAnswer?.label ?? ""}`,
                    )}`}
                    className="feedback-tutor-link"
                  >
                    Ask AI Tutor <ArrowRight size={12} aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <p>{feedback.explanation}</p>
            </div>
          )}

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="practice-actions">
            <div className="practice-actions-left">
              <button
                className="button button-secondary"
                type="button"
                disabled={index === 0}
                onClick={() => moveTo(index - 1)}
              >
                <ChevronLeft aria-hidden="true" size={17} /> Previous
              </button>

              {sessionStats.answeredCount > 0 && index < queue.length - 1 && (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setSessionFinished(true);
                  }}
                >
                  Finish session
                </button>
              )}
            </div>

            {!feedback ? (
              <button className="button" type="button" disabled={!selectedId || busy} onClick={submit}>
                {busy ? "Checking…" : "Check answer"}
              </button>
            ) : index < queue.length - 1 ? (
              <button className="button" type="button" onClick={() => moveTo(index + 1)}>
                Next question <ChevronRight aria-hidden="true" size={17} />
              </button>
            ) : (
              <button
                className="button"
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setSessionFinished(true);
                }}
              >
                <RotateCcw aria-hidden="true" size={16} /> View session summary
              </button>
            )}
          </div>

          {/* Question Provenance & Source Strip */}
          <div className={`practice-source-strip${question.isOfficial ? " is-official" : " is-authored"}`}>
            <div className="practice-source-info">
              <span className="practice-source-badge">
                {question.isOfficial ? (
                  <>
                    <ShieldCheck size={13} aria-hidden="true" />
                    <span>Syllabus-Calibrated</span>
                  </>
                ) : (
                  <>
                    <BadgeCheck size={13} aria-hidden="true" />
                    <span>Fluentio Authored</span>
                  </>
                )}
              </span>
              <span className="practice-source-text">
                <strong>Source:</strong>{" "}
                {question.sourceLabel ||
                  (question.isOfficial ? "Official syllabus specification" : "Original Fluentio practice")}
                {" · "}
                {question.isOfficial
                  ? `Aligned with ${
                      examCode === "JLPT"
                        ? "JEES / Japan Foundation (JLPT)"
                        : examCode === "DELE"
                          ? "Instituto Cervantes (DELE)"
                          : examCode === "DALF"
                            ? "France Éducation international (DALF)"
                            : `${examCode ?? "Official"} guidelines`
                    }`
                  : `Created in-house by Fluentio for ${examCode ?? "exam"} ${levelCode ?? ""} prep`}
              </span>
            </div>
            {officialSourceUrl && (
              <a
                href={officialSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="practice-source-link"
              >
                <span>Verify syllabus</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            )}
          </div>

          <p className="practice-shortcuts-hint" aria-hidden="true">
            Shortcuts: Press <kbd>1</kbd>–<kbd>4</kbd> or <kbd>A</kbd>–<kbd>D</kbd> to choose · <kbd>Enter</kbd> to check &amp; advance · <kbd>H</kbd> for hints · <kbd>L</kbd> to listen · <kbd>F</kbd> to flag
          </p>
        </section>
      )}
    </div>
  );
}
