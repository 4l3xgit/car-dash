import { useSettings } from './SettingsProvider'

/** Full-screen settings above the pager: a tab per section, the open section beside them. */
export function SettingsView() {
  const { isOpen, sections, sectionId, close, showSection } = useSettings()
  if (!isOpen) return null
  const current = sections.find((s) => s.id === sectionId)
  return (
    <section className="settings" aria-label="Settings view">
      <header className="settings-head">
        <button type="button" className="settings-back" onClick={close}>
          Back
        </button>
        <div>
          <h1>Settings</h1>
          <p className="settings-note">Meant for when parked. Please don’t use these while driving.</p>
        </div>
      </header>
      <div className="settings-body">
        <div className="settings-tabs" role="tablist" aria-label="Settings sections" aria-orientation="vertical">
          {sections.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === sectionId}
              className="settings-tab"
              onClick={() => showSection(s.id)}
            >
              {s.title}
            </button>
          ))}
        </div>
        <div className="settings-panel" role="tabpanel" aria-label={current?.title}>
          {current?.render()}
        </div>
      </div>
    </section>
  )
}
