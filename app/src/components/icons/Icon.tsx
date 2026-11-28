// One SVG per Figma Icon/*: 24 px grid, stroke 1.8, round caps, colour from the parent (currentColor).
// Paths copied from the Figma file. Add new icons here as screens need them.
import type { ReactElement } from "react";

const paths = {
  home: (
    <path d="M4.5 10.2L12 4.2L19.5 10.2V18.8C19.5 19.4667 19.1667 19.8 18.5 19.8H14.6V15.4C14.6 13.9333 13.7333 13.2 12 13.2C10.2667 13.2 9.4 13.9333 9.4 15.4V19.8H5.5C4.83333 19.8 4.5 19.4667 4.5 18.8V10.2Z" />
  ),
  collection: (
    <>
      <rect x="5.4" y="10.1" width="13.2" height="9.2" rx="1.5" />
      <path d="M6.6 6.3H17.4M8.8 3.6H15.2" />
    </>
  ),
  "deck-box": (
    <>
      <path d="M7.6 4H16.4C18 4 18.8 4.8 18.8 6.4V17.6C18.8 19.2 18 20 16.4 20H7.6C6 20 5.2 19.2 5.2 17.6V6.4C5.2 4.8 6 4 7.6 4Z" />
      <path d="M5.2 9.6H9.8C11.2667 11.4667 12.7333 11.4667 14.2 9.6H18.8" />
    </>
  ),
  people: (
    <>
      <path d="M9 4.8C10.7674 4.8 12.2 6.23264 12.2 8C12.2 9.76736 10.7674 11.2 9 11.2C7.23264 11.2 5.8 9.76736 5.8 8C5.8 6.23264 7.23264 4.8 9 4.8Z" />
      <path d="M3.5 19C3.5 15.7 5.9 13.6 9 13.6C12.1 13.6 14.5 15.7 14.5 19" />
      <path d="M16.6 6.5C17.9808 6.5 19.1 7.61925 19.1 9C19.1 10.3807 17.9808 11.5 16.6 11.5C15.2193 11.5 14.1 10.3807 14.1 9C14.1 7.61925 15.2193 6.5 16.6 6.5Z" />
      <path d="M16.2 13.7C18.9 13.7 20.6 15.6 20.6 18.4" />
    </>
  ),
  close: <path d="M6 6L18 18M18 6L6 18" />,
} satisfies Record<string, ReactElement>;

export type IconName = keyof typeof paths;

type IconProps = { name: IconName; className?: string };

/** Decorative: the control around it carries the accessible name. */
export function Icon({ name, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}
