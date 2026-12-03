"use client";

import { useEffect, useRef, useState } from "react";
import { createLilyRenderer, createLilyStill } from "./lilyRenderer";

export default function LilyCanvas({ entered }: { entered: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useRef<HTMLCanvasElement>(null);
  const enteredRef = useRef(entered);
  const refresh = useRef<() => void>(() => {});
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    enteredRef.current = entered;
    refresh.current();
  }, [entered]);

  useEffect(() => {
    const scene = stage.current!;
    const surface = canvas.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let time = 0;
    let formed = 0;
    let last = 0;
    let interval = 0;
    let slowFrames = 0;
    let lost = false;
    let pageActive = true;
    let pointer: number | null = null;
    let targetX = 0, targetY = 0, x = 0, y = 0;
    let rippleAt = -10;
    let paintStill: (() => void) | undefined;
    let renderer: ReturnType<typeof createLilyRenderer> | undefined;
    try { renderer = createLilyRenderer(surface); } catch { setFallback(true); }

    function draw(now: number) {
      frame = 0;
      if (!pageActive || document.hidden || lost || !renderer) return;
      if (last && now - last < interval - 2) { schedule(); return; }
      const elapsed = last ? now - last : 16;
      const dt = Math.min(elapsed / 1000, 0.05);
      last = now;
      time += dt;
      if (enteredRef.current) formed = motion.matches ? 1 : Math.min(1, formed + dt / 3.3);
      const smoothing = 1 - Math.exp(-dt * 4.8);
      x += (targetX - x) * smoothing;
      y += (targetY - y) * smoothing;
      renderer.draw(time, formed * formed * (3 - 2 * formed), motion.matches ? 0 : x, motion.matches ? 0 : y, time - rippleAt, motion.matches);
      if (!interval && time > 1.5 && !motion.matches) {
        slowFrames = elapsed > 23 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames > 28) { interval = 1000 / 30; renderer.lowerQuality(); }
      }
      if (!motion.matches) schedule();
    }

    function schedule() {
      if (!frame && pageActive && !document.hidden && !lost && renderer) frame = requestAnimationFrame(draw);
    }
    function resize() {
      if (!renderer || lost) {
        paintStill ??= createLilyStill(still.current!);
        paintStill();
      } else { renderer.resize(); schedule(); }
    }
    function hide() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      schedule();
    }
    function leavePage() { pageActive = false; hide(); }
    function returnToPage() { pageActive = true; hide(); }
    function contextLost(event: Event) {
      event.preventDefault();
      lost = true;
      setFallback(true);
      hide();
      resize();
    }
    function contextRestored() { lost = false; setFallback(false); resize(); }
    function move(event: PointerEvent) {
      if (motion.matches || !renderer || (event.pointerType !== "mouse" && event.pointerId !== pointer)) return;
      const rect = scene.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
      targetY = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    }
    function press(event: PointerEvent) {
      if (!event.isPrimary || motion.matches) return;
      const rect = scene.getBoundingClientRect();
      pointer = event.pointerId;
      scene.setPointerCapture(event.pointerId);
      rippleAt = time;
      renderer?.ripple((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
      move(event);
    }
    function release(event: PointerEvent) {
      if (pointer !== null && event.pointerId !== pointer) return;
      pointer = null;
      targetX = targetY = 0;
    }

    const observer = new ResizeObserver(resize);
    observer.observe(scene);
    refresh.current = schedule;
    resize();
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leavePage);
    window.addEventListener("pageshow", returnToPage);
    motion.addEventListener("change", hide);
    surface.addEventListener("webglcontextlost", contextLost);
    surface.addEventListener("webglcontextrestored", contextRestored);
    scene.addEventListener("pointerdown", press);
    scene.addEventListener("pointermove", move);
    scene.addEventListener("pointerleave", release);
    scene.addEventListener("lostpointercapture", release);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      refresh.current = () => {};
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", leavePage);
      window.removeEventListener("pageshow", returnToPage);
      motion.removeEventListener("change", hide);
      surface.removeEventListener("webglcontextlost", contextLost);
      surface.removeEventListener("webglcontextrestored", contextRestored);
      scene.removeEventListener("pointerdown", press);
      scene.removeEventListener("pointermove", move);
      scene.removeEventListener("pointerleave", release);
      scene.removeEventListener("lostpointercapture", release);
      renderer?.dispose();
    };
  }, []);

  return <div className="lily-stage" ref={stage} role="img" aria-label="A bouquet of crimson and pink particle lilies" data-renderer={fallback ? "canvas-2d" : "webgl"}>
    <canvas ref={canvas} aria-hidden="true" className={fallback ? "lily-hidden" : undefined} />
    <canvas ref={still} aria-hidden="true" className={fallback && entered ? "lily-still" : "lily-hidden"} />
  </div>;
}
