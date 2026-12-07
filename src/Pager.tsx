import { useRef, useState } from 'react'
import { GearIcon } from './GearIcon'
import { useSettings } from './settings/SettingsProvider'
import { useIdleReturn } from './useIdleReturn'
import { DashboardPage } from './pages/DashboardPage'
import { NavigatePage } from './pages/NavigatePage'
import { PlaceholderPage } from './pages/PlaceholderPage'

const PAGES = [
  { name: 'Dashboard', render: () => <DashboardPage /> },
  { name: 'Navigate', render: () => <NavigatePage /> },
  { name: 'Music', render: () => <PlaceholderPage title="Music" /> },
] as const

/** Three pages in a horizontal snap scroller, with tappable dots. Always starts on page 1. */
export function Pager() {
  const scroller = useRef<HTMLDivElement>(null)
  // While a tapped dot is scrolling the page into view, ignore the scroll
  // events of the pages passed on the way, so the dot doesn't flicker.
  const target = useRef<number | null>(null)
  const [active, setActive] = useState(0)
  const settings = useSettings()

  const goTo = (index: number) => {
    target.current = index
    setActive(index)
    // Smooth or instant is decided by CSS (`scroll-behavior`), which turns
    // smoothness off under reduced motion.
    const el = scroller.current
    el?.scrollTo?.({ left: index * el.clientWidth })
  }

  const touch = useIdleReturn(active, () => goTo(0))

  const onScroll = () => {
    const el = scroller.current
    if (!el || el.clientWidth === 0) return
    const index = Math.round(el.scrollLeft / el.clientWidth)
    if (target.current !== null) {
      if (index !== target.current) return
      target.current = null
    }
    setActive(index)
  }

  return (
    <div className="pager" onPointerDownCapture={touch} onTouchStartCapture={touch}>
      <div
        className="pages"
        ref={scroller}
        onScroll={onScroll}
        onTouchStart={() => {
          target.current = null
        }}
      >
        {PAGES.map((page, i) => (
          <section key={page.name} className="page" aria-label={page.name} aria-hidden={i !== active}>
            {page.render()}
          </section>
        ))}
      </div>
      <div className="pager-foot">
        <div className="dots" role="tablist" aria-label="Pages">
          {PAGES.map((page, i) => (
            <button
              key={page.name}
              type="button"
              role="tab"
              className="dot-button"
              aria-label={page.name}
              aria-selected={i === active}
              onClick={() => goTo(i)}
            >
              <span className="dot" />
            </button>
          ))}
        </div>
        {active === 0 && (
          <button type="button" className="gear" aria-label="Settings" onClick={() => settings.open()}>
            <GearIcon />
          </button>
        )}
      </div>
    </div>
  )
}
