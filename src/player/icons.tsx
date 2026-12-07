import type { ReactNode } from 'react'

/**
 * Solid, rounded transport icons (inline SVG, so iOS never swaps them for emoji).
 * Decorative: the button around them carries the accessible name. They take their
 * colour from the text (currentColor) and their size from the font size (1em).
 */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {children}
    </svg>
  )
}

export function PlayIcon() {
  return (
    <Icon>
      <path d="M8 5.5v13L19 12z" />
    </Icon>
  )
}

export function PauseIcon() {
  return (
    <Icon>
      <rect x="6.5" y="5.5" width="3.5" height="13" rx="1" />
      <rect x="14" y="5.5" width="3.5" height="13" rx="1" />
    </Icon>
  )
}

export function PreviousIcon() {
  return (
    <Icon>
      <rect x="5" y="5.5" width="3" height="13" rx="1" />
      <path d="M18.5 6v12L10 12z" />
    </Icon>
  )
}

export function NextIcon() {
  return (
    <Icon>
      <rect x="16" y="5.5" width="3" height="13" rx="1" />
      <path d="M5.5 6v12L14 12z" />
    </Icon>
  )
}
