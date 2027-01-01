import { useEffect, useRef, type ReactNode } from "react";
import { reducedMotion } from "./play";
import styles from "./Tilt.module.css";

const SCROLL = 500; // px of scroll for the full lean
const TURN = 30; // degrees of phone rotation for the full lean
const clamp = (n: number) => Math.max(-1, Math.min(1, n));

type AskOrientation = { requestPermission?: () => Promise<"granted" | "denied"> };
const orientation = () => (typeof DeviceOrientationEvent === "undefined" ? undefined : (DeviceOrientationEvent as unknown as AskOrientation));

/** Phones only: the sensor is there and turning the phone can move the card. */
export const canTilt = () => !!orientation() && window.matchMedia("(pointer: coarse)").matches && !reducedMotion();
/** Must run inside a tap: iPhone asks the player first. */
export const askTilt = async () => (await orientation()?.requestPermission?.().catch(() => "denied")) !== "denied";

/**
 * Live 3D (Figma Motion): the object leans towards the mouse, the finger or the scroll (up to 12°), light slides over it and its
 * shadow moves the other way. Only CSS variables change (--tilt-x, --tilt-y from -1 to 1); --pose-* is the lean at rest.
 * gyro: follow the phone too. foil: a rainbow that shifts with the lean.
 */
export function Tilt({ children, className = "", gyro, foil, glare = true }: { children: ReactNode; className?: string; gyro?: boolean; foil?: boolean; glare?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (reducedMotion()) return;
    const set = (x: number, y: number) => {
      el.style.setProperty("--tilt-x", x.toFixed(3));
      el.style.setProperty("--tilt-y", y.toFixed(3));
      el.style.setProperty("--tilt", Math.min(1, Math.hypot(x, y)).toFixed(3));
    };
    const rest = () => set(clamp(window.scrollY / SCROLL), 0);
    const point = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      set(clamp(1 - (2 * (e.clientY - r.top)) / r.height), clamp((2 * (e.clientX - r.left)) / r.width - 1));
    };
    let start: { beta: number; gamma: number } | null = null; // however the phone is held when it begins is "flat"
    const turn = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      start ??= { beta: e.beta, gamma: e.gamma };
      set(clamp((start.beta - e.beta) / TURN), clamp((e.gamma - start.gamma) / TURN));
    };
    rest();
    el.addEventListener("pointermove", point);
    for (const end of ["pointerleave", "pointerup", "pointercancel"] as const) el.addEventListener(end, rest);
    window.addEventListener("scroll", rest, { passive: true });
    if (gyro) window.addEventListener("deviceorientation", turn);
    return () => {
      el.removeEventListener("pointermove", point);
      for (const end of ["pointerleave", "pointerup", "pointercancel"] as const) el.removeEventListener(end, rest);
      window.removeEventListener("scroll", rest);
      window.removeEventListener("deviceorientation", turn);
    };
  }, [gyro]);
  return (
    <span ref={ref} className={`${styles.tilt} ${className}`}>
      {children}
      {foil && <span className={styles.foil} aria-hidden="true" />}
      {glare && (
        <span className={styles.glare} aria-hidden="true">
          <span />
        </span>
      )}
    </span>
  );
}
