"use client";

import {
  Award,
  CheckCircle2,
  Flame,
  Headphones,
  Heart,
  Sparkles,
  Volume2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type CardTheme = "mint" | "amber" | "lavender" | "rose" | "sky";

type LexiconEntry = {
  id: string;
  exam: string;
  flagLabel: string;
  langCode: string;
  greeting: string;
  term: string;
  reading: string;
  gloss: string;
  note: string;
  theme: CardTheme;
};

const LEXICON_ENTRIES: LexiconEntry[] = [
  {
    id: "jlpt-sakura",
    exam: "JLPT N5",
    flagLabel: "Japanese",
    langCode: "ja-JP",
    greeting: "こんにちは！",
    term: "桜・さくら",
    reading: "sa-ku-ra",
    gloss: "cherry blossom",
    note: "Essential everyday & seasonal noun",
    theme: "mint",
  },
  {
    id: "dele-contodo",
    exam: "DELE B2",
    flagLabel: "Spanish",
    langCode: "es-ES",
    greeting: "¡Hola!",
    term: "con todo",
    reading: "kon TO-do",
    gloss: "nevertheless",
    note: "High-frequency discourse connector",
    theme: "amber",
  },
  {
    id: "dalf-lumiere",
    exam: "DALF C1",
    flagLabel: "French",
    langCode: "fr-FR",
    greeting: "Bonjour !",
    term: "néanmoins",
    reading: "né-an-moins",
    gloss: "however, even so",
    note: "Formal essay & synthesis register",
    theme: "lavender",
  },
  {
    id: "jlpt-kaihatsu",
    exam: "JLPT N3",
    flagLabel: "Japanese",
    langCode: "ja-JP",
    greeting: "がんばろう！",
    term: "開発・かいはつ",
    reading: "kai-ha-tsu",
    gloss: "development",
    note: "Frequent reading passage kanji",
    theme: "rose",
  },
  {
    id: "dele-desear",
    exam: "DELE B1",
    flagLabel: "Spanish",
    langCode: "es-ES",
    greeting: "¡Vamos!",
    term: "ojalá",
    reading: "o-ha-LÁ",
    gloss: "hopefully / I wish",
    note: "Triggers present or imperfect subjunctive",
    theme: "sky",
  },
];

const CYCLE_MS = 3300;
const FLIP_OUT_MS = 580;

export function HeroMotionStage() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const swipeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragStartXRef = useRef<number | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [exitingIndex, setExitingIndex] = useState<number | null>(null);
  const [swipeDir, setSwipeDir] = useState<"left" | "right">("right");
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const advanceCard = useCallback(
    (direction: "left" | "right" = "right") => {
      if (exitingIndex !== null) return;
      const total = LEXICON_ENTRIES.length;
      const current = activeIndex;
      setSwipeDir(direction);
      setExitingIndex(current);
      setActiveIndex((current + 1) % total);

      if (swipeTimerRef.current) {
        globalThis.clearTimeout(swipeTimerRef.current);
      }
      swipeTimerRef.current = globalThis.setTimeout(() => {
        setExitingIndex(null);
        swipeTimerRef.current = null;
      }, FLIP_OUT_MS);
    },
    [activeIndex, exitingIndex]
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mediaQuery.matches;

    const handlePreferenceChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
      if (event.matches && stageRef.current) {
        targetRef.current = { x: 0, y: 0 };
        currentRef.current = { x: 0, y: 0 };
        stageRef.current.style.setProperty("--px", "0");
        stageRef.current.style.setProperty("--py", "0");
      }
    };

    mediaQuery.addEventListener("change", handlePreferenceChange);

    return () => {
      mediaQuery.removeEventListener("change", handlePreferenceChange);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      if (swipeTimerRef.current) {
        globalThis.clearTimeout(swipeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const timer = globalThis.setInterval(() => {
      if (!pausedRef.current && !reducedMotionRef.current && dragStartXRef.current === null) {
        advanceCard("right");
      }
    }, CYCLE_MS);

    return () => {
      globalThis.clearInterval(timer);
    };
  }, [advanceCard]);

  const scheduleParallaxTick = () => {
    if (rafRef.current !== null || reducedMotionRef.current) return;

    const step = () => {
      const el = stageRef.current;
      if (!el) {
        rafRef.current = null;
        return;
      }

      const nextX = currentRef.current.x + (targetRef.current.x - currentRef.current.x) * 0.11;
      const nextY = currentRef.current.y + (targetRef.current.y - currentRef.current.y) * 0.11;

      currentRef.current.x = nextX;
      currentRef.current.y = nextY;

      el.style.setProperty("--px", nextX.toFixed(4));
      el.style.setProperty("--py", nextY.toFixed(4));

      const settled =
        Math.abs(targetRef.current.x - nextX) < 0.0015 &&
        Math.abs(targetRef.current.y - nextY) < 0.0015;

      if (settled) {
        currentRef.current.x = targetRef.current.x;
        currentRef.current.y = targetRef.current.y;
        el.style.setProperty("--px", targetRef.current.x.toFixed(4));
        el.style.setProperty("--py", targetRef.current.y.toFixed(4));
        rafRef.current = null;
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current !== null) {
      const delta = event.clientX - dragStartXRef.current;
      setDragOffsetX(Math.max(-130, Math.min(130, delta)));
    }

    if (reducedMotionRef.current || event.pointerType !== "mouse") return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const normX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const normY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    targetRef.current = {
      x: Math.max(-1, Math.min(1, normX)),
      y: Math.max(-1, Math.min(1, normY)),
    };
    scheduleParallaxTick();
  };

  const handlePointerEnter = () => {
    pausedRef.current = true;
    setIsPaused(true);
  };

  const handlePointerLeave = () => {
    pausedRef.current = false;
    setIsPaused(false);
    dragStartXRef.current = null;
    setDragOffsetX(0);
    targetRef.current = { x: 0, y: 0 };
    scheduleParallaxTick();
  };

  const handleCardPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    dragStartXRef.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleCardPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const delta = event.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    setDragOffsetX(0);

    if (Math.abs(delta) > 36) {
      advanceCard(delta < 0 ? "left" : "right");
    } else if (!(event.target as HTMLElement).closest("button")) {
      advanceCard("right");
    }
  };

  const handleSpeakTerm = (entry: LexiconEntry) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSpeaking(true);
      globalThis.setTimeout(() => setIsSpeaking(false), 900);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const spokenText = entry.term.split("・")[0];
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = entry.langCode;
      utterance.rate = 0.88;
      utterance.pitch = 0.96;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  };

  const currentEntry = LEXICON_ENTRIES[activeIndex];
  const total = LEXICON_ENTRIES.length;

  return (
    <figure className="hero-artwork">
      <div
        ref={stageRef}
        className="hero-collage-stage"
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      >
        {/* Precision SVG orbital rings & cute pastel sparkle accents */}
        <svg
          className="hero-motion-svg"
          viewBox="0 0 600 340"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="heroArcIndigo" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0d9488" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#14b8a6" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#0e3835" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="heroArcStone" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0d9488" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#b9b3a6" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g className="hero-orbit-outer">
            <ellipse
              cx="300"
              cy="170"
              rx="258"
              ry="132"
              stroke="rgba(14, 56, 53, 0.1)"
              strokeWidth="1.2"
              strokeDasharray="4 9"
            />
            <ellipse
              cx="300"
              cy="170"
              rx="258"
              ry="132"
              stroke="url(#heroArcIndigo)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="135 1020"
              className="hero-arc-sweep"
            />
          </g>

          <g className="hero-orbit-inner">
            <ellipse
              cx="300"
              cy="170"
              rx="208"
              ry="104"
              stroke="url(#heroArcStone)"
              strokeWidth="1"
              strokeDasharray="2 11"
            />
          </g>

          <g className="hero-crosshairs" stroke="rgba(14, 56, 53, 0.22)" strokeWidth="1.2">
            <circle cx="534" cy="64" r="3" fill="rgba(20, 184, 166, 0.55)" stroke="none" className="hero-beacon-dot" />
            <circle cx="58" cy="264" r="2.8" fill="rgba(245, 158, 11, 0.55)" stroke="none" className="hero-beacon-dot hero-beacon-dot-alt" />
            <path
              d="M524 274l3-7 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"
              fill="rgba(13, 148, 136, 0.3)"
              stroke="none"
              className="hero-beacon-dot"
            />
            <path
              d="M68 58l2.5-5.5 2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z"
              fill="rgba(244, 114, 182, 0.36)"
              stroke="none"
              className="hero-beacon-dot hero-beacon-dot-alt"
            />
          </g>
        </svg>

        {/* Cute floating multilingual script badges */}
        <div className="hero-glyph-layer" aria-hidden="true">
          <span className="hero-glyph hero-glyph-1">あ</span>
          <span className="hero-glyph hero-glyph-2">ñ</span>
          <span className="hero-glyph hero-glyph-3">é</span>
          <span className="hero-glyph hero-glyph-4">語</span>
        </div>

        {/* Cute top-left greeting sticker */}
        <div className="hero-sticker hero-sticker-greeting" aria-hidden="true">
          <span className="hero-sticker-icon hero-sticker-icon-mint">
            <Sparkles size={13} />
          </span>
          <span className="hero-sticker-text" key={currentEntry.id + "-greet"}>
            {currentEntry.greeting}
          </span>
        </div>

        {/* Cute top-right streak sticker */}
        <div className="hero-sticker hero-sticker-streak" aria-hidden="true">
          <span className="hero-sticker-icon hero-sticker-icon-amber">
            <Flame size={14} />
          </span>
          <div className="hero-sticker-copy">
            <strong>14-day streak</strong>
            <span>Daily momentum</span>
          </div>
        </div>

        {/* Centerpiece: Auto-flipping Colored Swipe Card Stack */}
        <div className="hero-collage-float">
          <div className="hero-card-deck" aria-live="polite" aria-atomic="true">
            {LEXICON_ENTRIES.map((entry, idx) => {
              const offset = (idx - activeIndex + total) % total;
              const isFront = offset === 0;
              const isExiting = idx === exitingIndex;

              let positionClass = "stack-back";
              if (isExiting) {
                positionClass =
                  swipeDir === "left" ? "stack-exiting-left" : "stack-exiting-right";
              } else if (offset === 0) {
                positionClass = "stack-front";
              } else if (offset === 1) {
                positionClass = "stack-next-1";
              } else if (offset === 2) {
                positionClass = "stack-next-2";
              } else if (offset === 3) {
                positionClass = "stack-next-3";
              }

              const dragStyle =
                isFront && dragOffsetX !== 0
                  ? {
                      transform: `translate3d(${dragOffsetX}px, ${-Math.abs(dragOffsetX) * 0.08}px, 0) rotate(${dragOffsetX * 0.06}deg)`,
                      transition: "none",
                    }
                  : undefined;

              return (
                <div
                  key={entry.id}
                  className={`hero-swipe-card theme-${entry.theme} ${positionClass}`}
                  style={dragStyle}
                  aria-hidden={!isFront}
                  onPointerDown={isFront ? handleCardPointerDown : undefined}
                  onPointerUp={isFront ? handleCardPointerUp : undefined}
                >
                  <div className="hero-study-card-top">
                    <div className="hero-study-badges">
                      <span className={`hero-lexicon-tag theme-${entry.theme}`}>{entry.exam}</span>
                      <span className="hero-study-lang">{entry.flagLabel}</span>
                    </div>

                    <button
                      type="button"
                      className={`hero-sound-chip${isFront && isSpeaking ? " is-speaking" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSpeakTerm(entry);
                      }}
                      tabIndex={isFront ? 0 : -1}
                      aria-label={`Listen to ${entry.term}`}
                    >
                      <Volume2 size={14} aria-hidden="true" />
                      <span>{isFront && isSpeaking ? "Playing..." : "Listen"}</span>
                    </button>
                  </div>

                  <div className="hero-study-card-main">
                    <div className="hero-study-term-row">
                      <strong className="hero-study-term">{entry.term}</strong>
                      <span className="hero-study-reading">{entry.reading}</span>
                    </div>
                    <p className="hero-study-gloss">
                      <CheckCircle2 size={15} className="hero-study-check" aria-hidden="true" />
                      <span>{entry.gloss}</span>
                    </p>
                    <p className="hero-study-note">{entry.note}</p>
                  </div>

                  <div className="hero-study-card-foot">
                    <div className="hero-study-xp">
                      <Heart size={13} className="hero-study-heart" aria-hidden="true" />
                      <span>+15 XP · Active recall</span>
                    </div>
                    <span className="hero-swipe-hint">Auto-flipping deck</span>
                  </div>

                  {isFront && (
                    <span
                      key={`bar-${activeIndex}`}
                      className={`hero-lexicon-progress${isPaused ? " is-paused" : ""}`}
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Cute bottom-left audio sticker */}
        <div className="hero-cadence-pill" aria-hidden="true">
          <span className="hero-sticker-icon hero-sticker-icon-cyan">
            <Headphones size={13} />
          </span>
          <span className="hero-cadence-bars">
            <i />
            <i />
            <i />
          </span>
          <span>Soft native audio</span>
        </div>

        {/* Cute bottom-right mastery sticker */}
        <div className="hero-sticker hero-sticker-mastery" aria-hidden="true">
          <span className="hero-sticker-icon hero-sticker-icon-rose">
            <Award size={14} />
          </span>
          <div className="hero-sticker-copy">
            <strong>94% recall</strong>
            <span>Guided hints</span>
          </div>
        </div>
      </div>

      <figcaption className="hero-artwork-caption">
        <span>JLPT · DELE · DALF</span>
        <span aria-hidden="true" className="hero-caption-rule" />
        <span>Swipeable colored deck · Audio &amp; hints</span>
      </figcaption>
    </figure>
  );
}
