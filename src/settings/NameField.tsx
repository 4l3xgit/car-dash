import { useState } from 'react'

interface NameFieldProps {
  label: string
  /** The saved name. */
  value: string
  /** Called with each non-blank name as it is typed. */
  onRename: (name: string) => void
}

/**
 * Edits a saved name in place. A blank name is never saved: while the field is
 * blank the saved name stays, a message says so, and leaving the field puts
 * the saved name back. (Clearing the field to type a new name is still fine.)
 */
export function NameField({ label, value, onRename }: NameFieldProps) {
  // What the driver has typed, only while it differs from the saved name.
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? value
  const blank = shown.trim() === ''

  return (
    <div className="name-field">
      <input
        type="text"
        className="text-input"
        aria-label={label}
        value={shown}
        onChange={(e) => {
          setDraft(e.target.value)
          if (e.target.value.trim() !== '') onRename(e.target.value)
        }}
        onBlur={() => setDraft(null)}
      />
      {blank && (
        <p role="alert" className="form-error">
          A name can't be empty. The old name is kept.
        </p>
      )}
    </div>
  )
}
