import s from "./bits.module.css";

const textClass = { 20: "t-micro-xs", 32: "t-caption", 40: "t-subtitle-m", 64: "t-title-m" } as const;

/** First two letters, upper case: the same initials everywhere for the same person. */
export function initials(name: string): string {
  return name.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase();
}

/** Player avatar: photo when there is one, otherwise initials. Sizes 20, 32, 40, 64. */
export function Avatar({ name, photoUrl, size = 40 }: { name: string; photoUrl?: string; size?: 20 | 32 | 40 | 64 }) {
  return (
    <span className={`${s.avatar} ${textClass[size]}`} style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true">
      {photoUrl ? <img src={photoUrl} alt="" /> : initials(name)}
    </span>
  );
}
