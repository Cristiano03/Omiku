type Timing = { seconds: number; ease: readonly number[] | "easeOut"; delay?: number; fill?: FillMode };

/** One-off animation on a real element with the motion.ts values (seconds, bezier). Leaves no inline style behind. */
export function play(el: Element, frames: Keyframe[], { seconds, ease, delay = 0, fill = "backwards" }: Timing): Animation | undefined {
  // Tests run without the Web Animations API.
  return el.animate?.(frames, { duration: seconds * 1000, delay: delay * 1000, easing: ease === "easeOut" ? "ease-out" : `cubic-bezier(${ease.join()})`, fill });
}

export const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
