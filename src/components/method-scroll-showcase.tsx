"use client";

import Image from "next/image";
import { CalendarClock, CheckCircle2, Compass, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

type StepInfo = {
  num: string;
  title: string;
  description: string;
  tag: string;
  metricLabel: string;
  metricValue: string;
  imageSrc: string;
  imageAlt: string;
};

const STEPS: StepInfo[] = [
  {
    num: "01",
    title: "Set your target",
    description:
      "Choose your certification, level, current proficiency, exam date and available study time.",
    tag: "Goal Calibration",
    metricLabel: "Target exam",
    metricValue: "JLPT N4 · 60 days",
    imageSrc: "/images/method-step-1.jpg",
    imageAlt: "Student studying at a desk surrounded by target, checklist, trophy, and progress icons",
  },
  {
    num: "02",
    title: "Follow a paced plan",
    description:
      "Build from foundations into section practice, timed sets, checkpoints and final revision.",
    tag: "Daily Study Cadence",
    metricLabel: "Today’s rhythm",
    metricValue: "35 min · Audio + Grammar",
    imageSrc: "/images/method-step-2.jpg",
    imageAlt: "Interactive multilingual selection screen highlighting Japanese, Spanish, French, and global languages",
  },
  {
    num: "03",
    title: "Adjust from evidence",
    description:
      "Question attempts and missed tasks show which skills need another focused session.",
    tag: "Adaptive Feedback",
    metricLabel: "Readiness trend",
    metricValue: "+18% Weak-spot gain",
    imageSrc: "/images/method-step-3.jpg",
    imageAlt: "Stack of Spanish, Japanese Kanji, and French certification study books",
  },
];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function subscribeCompactViewport(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(max-width: 900px)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getCompactViewportSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 900px)").matches;
}

function buildRevealWords(text: string) {
  const rawWords = text.split(" ");
  const totalChars = Math.max(text.length, 1);
  const result: { word: string; chars: { ch: string; index: number }[]; totalChars: number }[] = [];
  let cursor = 0;

  for (const word of rawWords) {
    const chars: { ch: string; index: number }[] = [];
    for (const ch of Array.from(word)) {
      chars.push({ ch, index: cursor });
      cursor += 1;
    }
    cursor += 1;
    result.push({ word, chars, totalChars });
  }

  return result;
}

function LetterReveal({
  text,
  reveal,
  startOffset,
  spanWeight,
}: {
  text: string;
  reveal: number;
  startOffset: number;
  spanWeight: number;
}) {
  const words = useMemo(() => buildRevealWords(text), [text]);

  if (reveal >= 0.995) {
    return <>{text}</>;
  }

  return (
    <>
      {words.map((w, wIdx) => (
        <span key={wIdx}>
          <span className="how-word">
            {w.chars.map((c) => {
              const threshold = startOffset + (c.index / Math.max(w.totalChars - 1, 1)) * spanWeight;
              const charAlpha = clamp01((reveal - threshold) / 0.12);
              return (
                <span
                  key={c.index}
                  className="how-char"
                  style={{ opacity: charAlpha }}
                >
                  {c.ch}
                </span>
              );
            })}
          </span>
          {wIdx < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

export function MethodScrollShowcase() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
  const isCompactViewport = useSyncExternalStore(
    subscribeCompactViewport,
    getCompactViewportSnapshot,
    () => false,
  );

  useEffect(() => {
    if (reducedMotion) return;

    let rafId: number | null = null;

    const computeScrollProgress = () => {
      rafId = null;
      const track = trackRef.current;
      if (!track) return;

      const rect = track.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const scrollableDistance = rect.height - viewportH;

      // On mobile / compact viewports where sticky track is auto-height
      if (scrollableDistance <= 40) {
        const entered = clamp01((viewportH * 0.85 - rect.top) / Math.max(rect.height * 0.72, 1));
        setScrollProgress(Math.max(0.25, entered));
        return;
      }

      // Start progress gently as heading enters viewport, complete before leaving bottom
      const raw = (-rect.top + viewportH * 0.16) / (scrollableDistance + viewportH * 0.16);
      setScrollProgress(clamp01(raw));
    };

    const handleScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(computeScrollProgress);
      }
    };

    rafId = window.requestAnimationFrame(computeScrollProgress);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // The compact layout is a normal document flow, so keep all copy readable without scroll choreography.
  const progress = reducedMotion || isCompactViewport ? 1 : scrollProgress;

  const jumpToStep = useCallback((stepIndex: number) => {
    const track = trackRef.current;
    if (!track) return;
    const isMobile = window.innerWidth <= 900;
    if (isMobile) {
      const targetProgress = stepIndex === 0 ? 0.25 : stepIndex === 1 ? 0.6 : 1;
      setScrollProgress(targetProgress);
      return;
    }
    const rect = track.getBoundingClientRect();
    const absoluteTop = window.scrollY + rect.top;
    const scrollableDistance = Math.max(0, rect.height - window.innerHeight);
    const targetFraction = stepIndex === 0 ? 0.24 : stepIndex === 1 ? 0.6 : 0.96;
    const targetY = absoluteTop + scrollableDistance * targetFraction - window.innerHeight * 0.04;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  }, []);

  // Choreography timeline:
  // 0.00 - 0.07 : Heading comes in first
  // 0.07 - 0.24 : Step 01 reveals letter-by-letter (+ Node 1 & Image 1)
  // 0.24 - 0.44 : Dotted Line 1 draws dot-by-dot while Image slides 1 -> 2
  // 0.44 - 0.60 : Step 02 reveals letter-by-letter (+ Node 2) — invisible prior to 0.44!
  // 0.60 - 0.80 : Dotted Line 2 draws dot-by-dot while Image slides 2 -> 3
  // 0.80 - 0.96 : Step 03 reveals letter-by-letter (+ Node 3) — invisible prior to 0.80!
  const headingVisible = reducedMotion || progress >= 0.01;
  const step1Reveal = reducedMotion ? 1 : clamp01((progress - 0.07) / 0.17);
  const line1Fill = reducedMotion ? 1 : clamp01((progress - 0.24) / 0.20);
  const step2Reveal = reducedMotion ? 1 : clamp01((progress - 0.44) / 0.16);
  const line2Fill = reducedMotion ? 1 : clamp01((progress - 0.60) / 0.20);
  const step3Reveal = reducedMotion ? 1 : clamp01((progress - 0.80) / 0.16);

  const step1Reached = reducedMotion || step1Reveal > 0.02;
  const step2Reached = reducedMotion || step2Reveal > 0.02;
  const step3Reached = reducedMotion || step3Reveal > 0.02;

  const activeStep = step3Reached ? 2 : step2Reached ? 1 : 0;

  // Slide index (0..2 continuous interpolation for smooth horizontal sliding on right-hand stage)
  const continuousSlide = reducedMotion
    ? 2
    : line1Fill + line2Fill;

  // Traveling glow orb stays strictly at the active front edge of the drawn dotted path
  const lineTotalFraction = (line1Fill + line2Fill) / 2;
  const orbX = 20 + lineTotalFraction * 1160;
  const orbY = 28 + Math.sin(lineTotalFraction * Math.PI * 2) * -8;

  return (
    <div ref={trackRef} className="how-scroll-track">
      <div className="how-sticky-viewport">
        <div className="site-shell how-inner">
          {/* Top Split Stage: Left Heading + Right Sliding Visual Showcase */}
          <div className="how-top-stage">
            <div className={`how-heading-col${headingVisible ? " is-revealed" : ""}`}>
              <span className="how-eyebrow">HOW FLUENTIO WORKS</span>
              <h2 className="section-title">Preparation that follows the exam</h2>
              <p className="section-intro">
                Fluentio turns the date on your calendar into focused work you can complete each day.
              </p>

              {/* Step Pill Controls — upcoming steps remain completely invisible until unlocked */}
              <div className="how-step-switcher" role="tablist" aria-label="Preparation stages">
                {STEPS.map((step, idx) => {
                  const isReached =
                    (idx === 0 && step1Reached) ||
                    (idx === 1 && step2Reached) ||
                    (idx === 2 && step3Reached);
                  const isCurrent = activeStep === idx;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      tabIndex={isReached ? 0 : -1}
                      className={`how-switcher-pill${isCurrent ? " is-current" : ""}${isReached ? " is-reached" : " is-hidden"}`}
                      onClick={() => isReached && jumpToStep(idx)}
                    >
                      <span className="how-switcher-num">{step.num}</span>
                      <span>{step.title}</span>
                    </button>
                  );
                })}
              </div>

              <p className="how-scroll-cue" aria-hidden="true">
                {!step3Reached ? "Scroll down to reveal each step ↓" : "Full preparation path revealed ✓"}
              </p>
            </div>

            {/* Right-Hand Blank Space Visual Carousel Driven by Scroll */}
            <div
              className={`how-visual-stage${headingVisible ? " is-revealed" : ""}`}
              aria-live="polite"
            >
              <div className="how-visual-viewport">
                {STEPS.map((step, idx) => {
                  const delta = idx - continuousSlide;
                  const translatePercent = delta * 108;
                  const scale = Math.max(0.9, 1 - Math.abs(delta) * 0.08);
                  const isInitialSlide = !step1Reached && idx === 0;
                  const opacity = step1Reached
                    ? Math.max(0, 1 - Math.abs(delta) * 1.15)
                    : isInitialSlide
                      ? 1
                      : 0;
                  const isActive = (step1Reached && Math.abs(delta) < 0.5) || isInitialSlide;
                  const Icon = idx === 0 ? Compass : idx === 1 ? CalendarClock : TrendingUp;

                  return (
                    <figure
                      key={step.num}
                      className={`how-visual-slide${isActive ? " is-active" : ""}`}
                      style={{
                        transform: `translate3d(${translatePercent}%, 0, 0) scale(${scale})`,
                        opacity,
                        pointerEvents: isActive ? "auto" : "none",
                      }}
                    >
                      <div className="how-visual-image-wrap">
                        <Image
                          src={step.imageSrc}
                          alt={step.imageAlt}
                          width={640}
                          height={360}
                          className="how-visual-image"
                          priority={idx === 0}
                        />
                        <div className="how-visual-scrim" />
                        <div className="how-visual-badge">
                          <Icon size={14} aria-hidden="true" />
                          <span>{step.num} · {step.tag}</span>
                        </div>
                        <div className="how-visual-metric">
                          <CheckCircle2 size={14} aria-hidden="true" />
                          <span>{step.metricLabel}: <strong>{step.metricValue}</strong></span>
                        </div>
                      </div>
                    </figure>
                  );
                })}
              </div>

              {/* Slide Progress Dots — only unlocked steps show cleanly */}
              <div className="how-visual-dots" aria-hidden="true">
                {STEPS.map((step, idx) => {
                  const isReached =
                    (idx === 0 && step1Reached) ||
                    (idx === 1 && step2Reached) ||
                    (idx === 2 && step3Reached);
                  return (
                    <button
                      key={step.num}
                      type="button"
                      tabIndex={-1}
                      className={`how-visual-dot${activeStep === idx ? " is-active" : ""}${isReached ? " is-reached" : ""}`}
                      onClick={() => isReached && jumpToStep(idx)}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Middle Interactive Scroll-Drawn Dotted Timeline (zero pre-drawn lines or hidden nodes ahead) */}
          <div className="method-timeline-wrap how-scroll-timeline" aria-hidden="true">
            <svg className="method-timeline-svg" viewBox="0 0 1200 56" fill="none" preserveAspectRatio="none">
              <defs>
                <linearGradient id="scrollSeg1Grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#35c6d8" />
                  <stop offset="100%" stopColor="#ffffff" />
                </linearGradient>
                <linearGradient id="scrollSeg2Grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#a894ff" />
                </linearGradient>
                <clipPath id="seg1Clip">
                  <rect x="0" y="0" width={20 + line1Fill * 580} height="56" />
                </clipPath>
                <clipPath id="seg2Clip">
                  <rect x="600" y="0" width={line2Fill * 585} height="56" />
                </clipPath>
              </defs>

              {/* Scroll-drawn Dotted Line Segment 1 (01 -> 02) */}
              <path
                d="M20 28 C 240 28, 360 12, 600 28"
                stroke="url(#scrollSeg1Grad)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="5 8"
                clipPath="url(#seg1Clip)"
                style={{ opacity: line1Fill > 0.01 ? 1 : 0 }}
              />

              {/* Scroll-drawn Dotted Line Segment 2 (02 -> 03) */}
              <path
                d="M600 28 C 840 44, 960 28, 1180 28"
                stroke="url(#scrollSeg2Grad)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="5 8"
                clipPath="url(#seg2Clip)"
                style={{ opacity: line2Fill > 0.01 ? 1 : 0 }}
              />

              {/* Traveling Glow Orb at the tip of the drawn dotted path */}
              {step1Reached && (
                <g transform={`translate(${orbX.toFixed(1)}, ${orbY.toFixed(1)})`}>
                  <circle r="9" fill="rgba(53, 198, 216, 0.28)" />
                  <circle r="3.5" fill="#ffffff" />
                </g>
              )}

              {/* Node 1 (invisible until Step 01 starts) */}
              <g className="method-node" style={{ opacity: step1Reached ? 1 : 0, transition: "opacity 240ms ease" }}>
                <circle cx="20" cy="28" r="11" stroke="rgba(53, 198, 216, 0.65)" strokeWidth="1.2" />
                <circle cx="20" cy="28" r="4.5" fill="#35c6d8" />
              </g>

              {/* Node 2 (completely invisible until Dotted Line 1 reaches it) */}
              <g className="method-node" style={{ opacity: step2Reached ? 1 : 0, transition: "opacity 240ms ease" }}>
                <circle cx="600" cy="28" r="11" stroke="rgba(255, 255, 255, 0.65)" strokeWidth="1.2" />
                <circle cx="600" cy="28" r="4.5" fill="#ffffff" />
              </g>

              {/* Node 3 (completely invisible until Dotted Line 2 reaches it) */}
              <g className="method-node" style={{ opacity: step3Reached ? 1 : 0, transition: "opacity 240ms ease" }}>
                <circle cx="1180" cy="28" r="11" stroke="rgba(168, 148, 255, 0.75)" strokeWidth="1.2" />
                <circle cx="1180" cy="28" r="4.5" fill="#a894ff" />
              </g>
            </svg>
          </div>

          {/* Bottom 3 Step Cards — Upcoming cards stay 100% invisible, then reveal letter-by-letter */}
          <div className="how-grid how-scroll-grid">
            {STEPS.map((step, idx) => {
              const reveal = idx === 0 ? step1Reveal : idx === 1 ? step2Reveal : step3Reveal;
              const isReached = reveal > 0.02;
              const isCurrent = activeStep === idx;

              return (
                <article
                  key={step.num}
                  onClick={() => isReached && jumpToStep(idx)}
                  aria-hidden={!isReached}
                  className={`how-item how-scroll-card${isReached ? " is-visible" : " is-hidden"}${isCurrent ? " is-current" : ""}`}
                >
                  <div className="how-card-top">
                    <span className="how-step-num" aria-hidden="true">{step.num}</span>
                  </div>
                  <h3>
                    <LetterReveal
                      text={step.title}
                      reveal={reveal}
                      startOffset={0}
                      spanWeight={0.34}
                    />
                  </h3>
                  <p>
                    <LetterReveal
                      text={step.description}
                      reveal={reveal}
                      startOffset={0.24}
                      spanWeight={0.62}
                    />
                  </p>

                  {/* Mobile inline image + vertical dotted connector */}
                  <div className="how-mobile-visual">
                    <Image
                      src={step.imageSrc}
                      alt={step.imageAlt}
                      width={480}
                      height={270}
                      className="how-mobile-img"
                    />
                  </div>
                  {idx < STEPS.length - 1 && <div className="how-mobile-dotted-connector" aria-hidden="true" />}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
