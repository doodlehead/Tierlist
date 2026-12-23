import { useEffect, useEffectEvent, useRef } from "react";

export interface Scene {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  // Seconds since the scene started.
  time: number;
  dark: boolean;
}

const frameTime = 1000 / 30;

// Draws a slow scene behind the page. It keeps to 30 frames a second, stops
// while the tab is hidden, and draws one still frame for reduced motion.
export function useCanvas(draw: (scene: Scene) => void) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paint = useEffectEvent(draw);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    let frame = 0;
    let last = -Infinity;
    // Starts partway in, so a still frame isn't an empty one.
    const start = performance.now() - 20_000;

    const render = (now: number) => {
      const { clientWidth: width, clientHeight: height } = element;
      const ratio = Math.min(devicePixelRatio, 1.5);
      if (element.width !== Math.round(width * ratio)) last = -Infinity;
      if (now - last < frameTime - 2) return;
      last = now;
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const time = (now - start) / 1000;
      const dark = root.classList.contains("dark");
      paint({ context, width, height, time, dark });
    };
    const loop = (now: number) => {
      render(now);
      frame = requestAnimationFrame(loop);
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      last = -Infinity;
      if (document.hidden) return;
      if (still.matches) render(performance.now());
      else frame = requestAnimationFrame(loop);
    };
    restart();
    const size = new ResizeObserver(restart);
    size.observe(element);
    // Dark mode changes a still frame's colors.
    const mode = new MutationObserver(restart);
    mode.observe(root, { attributeFilter: ["class"] });
    still.addEventListener("change", restart);
    document.addEventListener("visibilitychange", restart);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      mode.disconnect();
      still.removeEventListener("change", restart);
      document.removeEventListener("visibilitychange", restart);
    };
  }, []);

  return canvas;
}
