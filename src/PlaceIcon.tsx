import type { IconName } from './storage/document'

const PATHS: Record<IconName, string> = {
  home: 'M4 15.5 16 5l12 10.5M7 13.5V27h6.5v-7h5v7H25V13.5',
  work: 'M5 10h22v16H5zM12 10V6h8v4M5 17h22',
  heart: 'M16 27S5 20 5 12.5A6 6 0 0 1 16 9a6 6 0 0 1 11 3.5C27 20 16 27 16 27z',
  gym: 'M4 12v8M8 9v14M24 9v14M28 12v8M8 16h16',
  fuel: 'M7 27V7h12v20M5 27h16M19 14h3a2 2 0 0 1 2 2v7a2 2 0 0 0 4 0V12l-3-3M10 12h6',
  pin: 'M16 28s9-8.5 9-15a9 9 0 0 0-18 0c0 6.5 9 15 9 15zM16 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z',
}

/** Decorative icon for a saved place (the place's name is the accessible label). */
export function PlaceIcon({ name }: { name: IconName }) {
  return (
    <svg
      className="place-icon"
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
