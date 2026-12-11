"use client";

import { useEffect, useRef } from "react";

export function LandingMotionDirector() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-landing-motion]");
    if (!root) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const revealNodes = Array.from(root.querySelectorAll<HTMLElement>("[data-motion]"));

    if (reducedMotion) {
      revealNodes.forEach((node) => node.setAttribute("data-visible", "true"));
      return;
    }

    root.classList.add("motion-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-visible", "true");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    revealNodes.forEach((node) => {
      if (node.getAttribute("data-visible") !== "true") {
        observer.observe(node);
      }
    });

    const revealPassedNodes = () => {
      const revealLine = window.innerHeight * 0.92;
      revealNodes.forEach((node) => {
        if (
          node.getAttribute("data-visible") !== "true" &&
          node.getBoundingClientRect().top < revealLine
        ) {
          node.setAttribute("data-visible", "true");
          observer.unobserve(node);
        }
      });
    };

    const revealFallbackTimer = window.setTimeout(() => {
      revealNodes.forEach((node) => node.setAttribute("data-visible", "true"));
      observer.disconnect();
    }, 2500);

    // Scroll-linked top progress hairline + hero 360 flip transition (GPU transform only)
    let scrollRaf: number | null = null;
    const heroSource = root.querySelector<HTMLElement>("[data-hero-flip-source]");
    const nextTarget = root.querySelector<HTMLElement>("[data-hero-flip-target]");

    const updateScrollProgress = () => {
      scrollRaf = null;
      // Also reveal passed content on scroll so skipped observer callbacks cannot leave gaps.
      revealPassedNodes();

      const bar = barRef.current;
      if (bar) {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
        bar.style.setProperty("--scroll-p", progress.toFixed(4));
      }

      if (heroSource) {
        const heroRect = heroSource.getBoundingClientRect();
        const scrolledPast = Math.max(0, -heroRect.top);
        const heroRange = Math.max(260, heroRect.height * 0.85);
        const heroFlip = Math.min(1, scrolledPast / heroRange);
        heroSource.style.setProperty("--hero-flip", heroFlip.toFixed(4));
      }

      if (nextTarget) {
        const nextRect = nextTarget.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const startY = vh * 0.98;
        const endY = vh * 0.34;
        const raw = (startY - nextRect.top) / Math.max(120, startY - endY);
        const nextFlip = Math.min(1, Math.max(0, raw));
        nextTarget.style.setProperty("--next-flip", nextFlip.toFixed(4));
      }
    };

    const onScroll = () => {
      if (scrollRaf === null) {
        scrollRaf = window.requestAnimationFrame(updateScrollProgress);
      }
    };

    updateScrollProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // Subtle pointer spotlight for dark/accent interactive surfaces
    const spotlights = Array.from(root.querySelectorAll<HTMLElement>("[data-motion-spotlight]"));
    const cleanups: Array<() => void> = [];

    spotlights.forEach((el) => {
      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const rect = el.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        el.style.setProperty("--spot-x", `${x.toFixed(2)}%`);
        el.style.setProperty("--spot-y", `${y.toFixed(2)}%`);
        el.setAttribute("data-spot-active", "true");
      };

      const onLeave = () => {
        el.removeAttribute("data-spot-active");
      };

      el.addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("pointerleave", onLeave, { passive: true });
      cleanups.push(() => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
      });
    });

    return () => {
      observer.disconnect();
      window.clearTimeout(revealFallbackTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (scrollRaf !== null) {
        window.cancelAnimationFrame(scrollRaf);
      }
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <div className="scroll-progress-track" aria-hidden="true">
      <div ref={barRef} className="scroll-progress-bar" />
    </div>
  );
}
