import type { SavedDocument } from '../storage/document'
import { useSavedDocument } from '../storage/useSavedDocument'

type Choice = SavedDocument['theme']

const CHOICES: { value: Choice; label: string; hint: string }[] = [
  { value: 'auto', label: 'Auto', hint: 'Night after sunset, Day after sunrise, where you are.' },
  { value: 'day', label: 'Day', hint: 'Full brightness, always.' },
  { value: 'night', label: 'Night', hint: 'Dimmed, always.' },
]

export function ThemeSection() {
  const { document, update } = useSavedDocument()
  return (
    <div role="radiogroup" aria-label="Theme" className="theme-choices">
      {CHOICES.map((c) => (
        <button
          key={c.value}
          type="button"
          role="radio"
          aria-label={c.label}
          aria-checked={document.theme === c.value}
          className="theme-choice"
          onClick={() => update({ theme: c.value })}
        >
          <span className="theme-choice-label">{c.label}</span>
          <span className="lbl">{c.hint}</span>
        </button>
      ))}
    </div>
  )
}
