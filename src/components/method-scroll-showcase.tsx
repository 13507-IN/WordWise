"use client";

import Image from "next/image";
import { CalendarClock, CheckCircle2, Compass, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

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
    imageAlt: "Illustration of exam target calibration with glowing compass and certification markers",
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
    imageAlt: "Illustration of layered daily study schedule cards and rhythmic progress waves",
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
    imageAlt: "Illustration of upward readiness analytics curve and illuminated mastery nodes",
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

export function MethodScrollShowcase() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0.14);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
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

      // On compact layouts where track isn't taller than viewport, map section entry smoothly
      if (scrollableDistance <= 40) {
        const entered = clamp01((viewportH * 0.88 - rect.top) / Math.max(rect.height * 0.72, 1));
        setScrollProgress(Math.max(0.18, entered));
        return;
      }

      const raw = (-rect.top + viewportH * 0.14) / (scrollableDistance + viewportH * 0.14);
      setScrollProgress(clamp01(raw));
    };

    const handleScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(computeScrollProgress);
      }
    };

    // Schedule initial measurement asynchronously to avoid synchronous effect cascading render
    rafId = window.requestAnimationFrame(computeScrollProgress);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const progress = reducedMotion ? 1 : scrollProgress;

  const jumpToStep = useCallback((stepIndex: number) => {
    const track = trackRef.current;
    if (!track) return;
    const isMobile = window.innerWidth <= 900;
    if (isMobile) {
      const targetProgress = stepIndex === 0 ? 0.25 : stepIndex === 1 ? 0.58 : 0.96;
      setScrollProgress(targetProgress);
      return;
    }
    const rect = track.getBoundingClientRect();
    const absoluteTop = window.scrollY + rect.top;
    const scrollableDistance = Math.max(0, rect.height - window.innerHeight);
    const targetFraction = stepIndex === 0 ? 0.18 : stepIndex === 1 ? 0.54 : 0.92;
    const targetY = absoluteTop + scrollableDistance * targetFraction - window.innerHeight * 0.04;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  }, []);

  const headingVisible = reducedMotion || progress >= 0.02;
  const step1Visible = reducedMotion || progress >= 0.10;
  const line1Fill = reducedMotion ? 1 : clamp01((progress - 0.22) / 0.26);
  const step2Visible = reducedMotion || progress >= 0.46;
  const line2Fill = reducedMotion ? 1 : clamp01((progress - 0.56) / 0.26);
  const step3Visible = reducedMotion || progress >= 0.80;

  const activeStep = step3Visible && progress >= 0.78 ? 2 : step2Visible && progress >= 0.44 ? 1 : 0;

  // Slide index (0..2 continuous interpolation for smooth horizontal sliding on right-hand stage)
  const continuousSlide = reducedMotion
    ? 2
    : clamp01((progress - 0.22) / 0.26) + clamp01((progress - 0.56) / 0.26);

  // SVG path progress coordinates for traveling glow orb along the dotted line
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

              {/* Step Pill Controls */}
              <div className="how-step-switcher" role="tablist" aria-label="Preparation stages">
                {STEPS.map((step, idx) => {
                  const isReached =
                    (idx === 0 && step1Visible) ||
                    (idx === 1 && step2Visible) ||
                    (idx === 2 && step3Visible);
                  const isCurrent = activeStep === idx;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      className={`how-switcher-pill${isCurrent ? " is-current" : ""}${isReached ? " is-reached" : ""}`}
                      onClick={() => jumpToStep(idx)}
                    >
                      <span className="how-switcher-num">{step.num}</span>
                      <span>{step.title}</span>
                    </button>
                  );
                })}
              </div>

              <p className="how-scroll-cue" aria-hidden="true">
                {progress < 0.85 ? "Scroll down to trace the path ↓" : "Full roadmap unlocked ✓"}
              </p>
            </div>

            {/* Right-Hand Blank Space Visual Carousel Driven by Scroll */}
            <div className="how-visual-stage" aria-live="polite">
              <div className="how-visual-viewport">
                {STEPS.map((step, idx) => {
                  const delta = idx - continuousSlide;
                  const translatePercent = delta * 108;
                  const scale = Math.max(0.9, 1 - Math.abs(delta) * 0.08);
                  const opacity = Math.max(0, 1 - Math.abs(delta) * 1.15);
                  const isActive = Math.abs(delta) < 0.5;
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

              {/* Slide Progress Dots */}
              <div className="how-visual-dots" aria-hidden="true">
                {STEPS.map((step, idx) => (
                  <button
                    key={step.num}
                    type="button"
                    tabIndex={-1}
                    className={`how-visual-dot${activeStep === idx ? " is-active" : ""}`}
                    onClick={() => jumpToStep(idx)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Middle Interactive Scroll-Drawn Dotted Timeline */}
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

              {/* Base subtle dotted guide across full track */}
              <path
                d="M20 28 C 240 28, 360 12, 600 28 C 840 44, 960 28, 1180 28"
                stroke="rgba(255, 255, 255, 0.16)"
                strokeWidth="1.5"
                strokeDasharray="4 9"
              />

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

              {/* Traveling Glow Orb along the dotted path */}
              {step1Visible && (
                <g transform={`translate(${orbX.toFixed(1)}, ${orbY.toFixed(1)})`}>
                  <circle r="9" fill="rgba(53, 198, 216, 0.25)" />
                  <circle r="3.5" fill="#ffffff" />
                </g>
              )}

              {/* Node 1 */}
              <g className={`method-node${step1Visible ? " is-active" : ""}`}>
                <circle
                  cx="20"
                  cy="28"
                  r={step1Visible ? 11 : 7}
                  stroke={step1Visible ? "rgba(53, 198, 216, 0.65)" : "rgba(255,255,255,0.2)"}
                  strokeWidth="1.2"
                />
                <circle cx="20" cy="28" r="4.5" fill={step1Visible ? "#35c6d8" : "rgba(255,255,255,0.28)"} />
              </g>

              {/* Node 2 */}
              <g className={`method-node${step2Visible ? " is-active" : ""}`}>
                <circle
                  cx="600"
                  cy="28"
                  r={step2Visible ? 11 : 7}
                  stroke={step2Visible ? "rgba(255, 255, 255, 0.65)" : "rgba(255,255,255,0.2)"}
                  strokeWidth="1.2"
                />
                <circle cx="600" cy="28" r="4.5" fill={step2Visible ? "#ffffff" : "rgba(255,255,255,0.28)"} />
              </g>

              {/* Node 3 */}
              <g className={`method-node${step3Visible ? " is-active" : ""}`}>
                <circle
                  cx="1180"
                  cy="28"
                  r={step3Visible ? 11 : 7}
                  stroke={step3Visible ? "rgba(168, 148, 255, 0.7)" : "rgba(255,255,255,0.2)"}
                  strokeWidth="1.2"
                />
                <circle cx="1180" cy="28" r="4.5" fill={step3Visible ? "#a894ff" : "rgba(255,255,255,0.28)"} />
              </g>
            </svg>
          </div>

          {/* Bottom 3 Step Cards (Sequentially Revealed as You Scroll) */}
          <div className="how-grid how-scroll-grid">
            {STEPS.map((step, idx) => {
              const visible =
                (idx === 0 && step1Visible) ||
                (idx === 1 && step2Visible) ||
                (idx === 2 && step3Visible);
              const isCurrent = activeStep === idx;

              return (
                <article
                  key={step.num}
                  onClick={() => jumpToStep(idx)}
                  className={`how-item how-scroll-card${visible ? " is-visible" : ""}${isCurrent ? " is-current" : ""}`}
                >
                  <div className="how-card-top">
                    <span className="how-step-num" aria-hidden="true">{step.num}</span>
                    <span className="how-step-state">
                      {isCurrent ? "Active" : visible ? "Unlocked" : "Upcoming"}
                    </span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>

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
