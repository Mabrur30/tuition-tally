import { memo, useCallback, useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotion,
} from 'motion/react'
import { Link } from 'react-router-dom'
import './TallyHero.css'

const TILES = [
  {
    id: 'students',
    label: 'Students',
    icon: 'students',
    headline: 'Ashif Rahman',
    detail: 'Class 8 · BDT 1,500/mo',
  },
  {
    id: 'attendance',
    label: 'Attendance',
    icon: 'attendance',
    headline: 'Ashif Rahman',
    detail: 'Today · Present',
    tag: 'Present',
    tone: 'success',
  },
  {
    id: 'lesson',
    label: 'Lesson note',
    icon: 'lesson',
    headline: 'Linear equations',
    detail: 'Topic covered today',
  },
  {
    id: 'homework',
    label: 'Homework',
    icon: 'homework',
    headline: 'Practice 1–5',
    detail: 'For the next class',
  },
  {
    id: 'payments',
    label: 'Payments',
    icon: 'payments',
    headline: 'BDT 1,500',
    detail: 'Ashif Rahman',
    tag: 'Paid',
    tone: 'success',
  },
  {
    id: 'due',
    label: 'Monthly due',
    icon: 'due',
    headline: 'BDT 500',
    detail: 'Nusrat Jahan',
    tag: 'Due',
    tone: 'danger',
  },
]

const TABS = [
  {
    id: 'month',
    label: 'Whole month',
    lines: ['Teach More,', 'Track Less,', 'Forget Nothing.'],
    tiles: ['students', 'attendance', 'lesson', 'homework', 'payments', 'due'],
  },
  {
    id: 'daily',
    label: 'Daily class',
    lines: ['One Tap,', 'Every Class,', 'Marked.'],
    tiles: ['students', 'attendance', 'lesson', 'homework'],
  },
  {
    id: 'notes',
    label: 'Lesson notes',
    lines: ['Remember', 'What You', 'Taught.'],
    tiles: ['lesson', 'homework', 'students'],
  },
  {
    id: 'fees',
    label: 'Fees',
    lines: ['Know Who', 'Paid And', 'Who Owes.'],
    tiles: ['payments', 'due', 'students'],
  },
]

function TileIcon({ name }) {
  const paths = {
    students: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 19v-1.5a5.5 5.5 0 0 1 11 0V19zM16 5.5a3 3 0 0 1 0 5.8M17 14a4.5 4.5 0 0 1 3.5 4.4V19" />
      </>
    ),
    attendance: (
      <>
        <rect x="3.5" y="4.5" width="17" height="16" rx="3" />
        <path d="M8 3v3M16 3v3M7 12l2.5 2.5L17 8" />
      </>
    ),
    lesson: (
      <>
        <path d="M6 3.5h8l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 20V5a1.5 1.5 0 0 1 2-1.5z" />
        <path d="M14 4v4h4M8 13h8M8 17h6" />
      </>
    ),
    homework: (
      <>
        <path d="M4.5 4.5h15v16h-15zM8 8h8M8 12h8M8 16h5" />
        <path d="M7 2.5v4M17 2.5v4" />
      </>
    ),
    payments: (
      <>
        <rect x="3" y="5" width="18" height="15" rx="3" />
        <path d="M3 9h18M7 15h3" />
      </>
    ),
    due: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
      </>
    ),
  }

  return (
    <svg
      aria-hidden="true"
      className="tally-tile__icon"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  )
}

const AnimatedHeadline = memo(function AnimatedHeadline({
  lines,
  reduceMotion,
}) {
  return (
    <>
      <span className="tally-hero__sr-only">{lines.join(' ')}</span>
      <span aria-hidden="true" className="tally-hero__headline-lines">
        {lines.map((line, lineIndex) => (
          <span
            className={lineIndex === lines.length - 1 ? 'is-accent' : ''}
            key={`line-${lineIndex}`}
          >
            {reduceMotion
              ? line
              : Array.from(line).map((letter, index) => (
                  <motion.span
                    animate={{ y: '0%', opacity: 1 }}
                    className="tally-hero__letter"
                    initial={{ y: '110%', opacity: 0 }}
                    key={`${line}-${letter}-${index}`}
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 28,
                      delay: index * 0.018,
                    }}
                  >
                    {letter === ' ' ? '\u00a0' : letter}
                  </motion.span>
                ))}
          </span>
        ))}
      </span>
    </>
  )
})

const TallyTile = memo(function TallyTile({
  tile,
  index,
  isSelected,
  reduceMotion,
  onToggle,
}) {
  return (
    <motion.button
      animate={{
        y: isSelected && !reduceMotion ? -6 : 0,
        scale: isSelected && !reduceMotion ? 1.025 : 1,
        opacity: isSelected ? 1 : 0.48,
      }}
      aria-pressed={isSelected}
      className={`tally-tile${isSelected ? ' is-selected' : ''}`}
      onClick={() => onToggle(tile.id)}
      style={{ zIndex: isSelected ? 2 : 1 }}
      type="button"
      transition={
        reduceMotion
          ? { duration: 0 }
          : {
              type: 'spring',
              stiffness: 360,
              damping: 24,
              delay: isSelected ? (index % 3) * 0.035 : 0,
            }
      }
      whileTap={reduceMotion ? undefined : { scale: 0.98 }}
    >
      <span className="tally-tile__top">
        <span className="tally-tile__identity">
          <span className="tally-tile__icon-wrap">
            <TileIcon name={tile.icon} />
          </span>
          <span className="tally-tile__label">{tile.label}</span>
        </span>
        {isSelected && (
          <span className="tally-tile__check" aria-label="In tally">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="m3.5 8 3 3 6-6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
          </span>
        )}
      </span>
      <span className="tally-tile__headline">{tile.headline}</span>
      <span className="tally-tile__bottom">
        <span className="tally-tile__detail">{tile.detail}</span>
        {tile.tag && (
          <span className={`tally-tile__tag is-${tile.tone}`}>{tile.tag}</span>
        )}
      </span>
    </motion.button>
  )
})

const TallyChip = memo(function TallyChip({ tile, onRemove }) {
  return (
    <button
      aria-label={`Remove ${tile.label} from your tally`}
      className="tally-dock__chip"
      onClick={() => onRemove(tile.id)}
      type="button"
    >
      {tile.label}
      <span aria-hidden="true">×</span>
    </button>
  )
})

const TallyDock = memo(function TallyDock({
  selectedTileIds,
  isDefaultSelection,
  reduceMotion,
  onReset,
  onToggle,
}) {
  return (
    <div className="tally-dock">
      <div className="tally-dock__heading">
        <div>
          <p className="tally-dock__eyebrow">YOUR DAILY TALLY</p>
          <div className="tally-dock__count" aria-hidden="true">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -14, opacity: 0 }}
                initial={reduceMotion ? false : { y: 14, opacity: 0 }}
                key={selectedTileIds.length}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 380, damping: 26 }
                }
              >
                {selectedTileIds.length}{' '}
                {selectedTileIds.length === 1 ? 'step' : 'steps'}
              </motion.span>
            </AnimatePresence>
          </div>
          <span className="tally-hero__sr-only" aria-live="polite">
            {selectedTileIds.length}{' '}
            {selectedTileIds.length === 1 ? 'step' : 'steps'} in your daily
            tally
          </span>
        </div>
        {!isDefaultSelection && (
          <button className="tally-dock__reset" onClick={onReset} type="button">
            Reset
          </button>
        )}
      </div>
      {selectedTileIds.length > 0 ? (
        <div className="tally-dock__chips" aria-label="Selected tally steps">
          {TILES.filter((tile) => selectedTileIds.includes(tile.id)).map(
            (tile) => (
              <TallyChip key={tile.id} onRemove={onToggle} tile={tile} />
            ),
          )}
        </div>
      ) : (
        <p className="tally-dock__empty">Tap tiles above to build your tally</p>
      )}
      <Link
        aria-disabled={selectedTileIds.length === 0 || undefined}
        className={`tally-dock__cta${selectedTileIds.length === 0 ? ' is-disabled' : ''}`}
        onClick={(event) => {
          if (selectedTileIds.length === 0) {
            event.preventDefault()
          }
        }}
        tabIndex={selectedTileIds.length === 0 ? -1 : undefined}
        to="/register"
      >
        Start with these
        <span aria-hidden="true">→</span>
      </Link>
    </div>
  )
})

function TallyHero({ user, demoEnabled, demoError, demoLoading, onTryDemo }) {
  const reduceMotion = useReducedMotion()
  const [activeTabId, setActiveTabId] = useState('month')
  const [selectedTileIds, setSelectedTileIds] = useState(TABS[0].tiles)
  const [sweepId, setSweepId] = useState(null)
  const [isHeroVisible, setIsHeroVisible] = useState(false)
  const [isPageVisible, setIsPageVisible] = useState(() => !document.hidden)
  const tabRefs = useRef([])
  const heroRef = useRef(null)
  const boardRef = useRef(null)
  const boardBounds = useRef(null)
  const pointerFrame = useRef(0)
  const pointerPosition = useRef({ x: 50, y: 50 })
  const sweepControls = useAnimationControls()
  const activeTab = TABS.find((tab) => tab.id === activeTabId) ?? TABS[0]
  const isAnimationActive = isHeroVisible && isPageVisible && !reduceMotion
  const isDefaultSelection =
    selectedTileIds.length === activeTab.tiles.length &&
    activeTab.tiles.every((tileId) => selectedTileIds.includes(tileId))

  useEffect(() => {
    function updateBoardBounds() {
      if (!boardRef.current) {
        return
      }
      const { left, top, width, height } =
        boardRef.current.getBoundingClientRect()
      boardBounds.current = { left, top, width, height }
    }

    updateBoardBounds()
    window.addEventListener('resize', updateBoardBounds)
    window.addEventListener('scroll', updateBoardBounds, true)
    return () => {
      window.removeEventListener('resize', updateBoardBounds)
      window.removeEventListener('scroll', updateBoardBounds, true)
      window.cancelAnimationFrame(pointerFrame.current)
    }
  }, [])

  useEffect(() => {
    const hero = heroRef.current
    const handleVisibilityChange = () => setIsPageVisible(!document.hidden)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    if (!hero || !('IntersectionObserver' in window)) {
      setIsHeroVisible(true)
      return () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      setIsHeroVisible(entry.isIntersecting)
    })
    observer.observe(hero)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  useEffect(() => {
    if (sweepId === null) {
      return
    }
    if (!isAnimationActive) {
      sweepControls.stop()
      return
    }
    sweepControls.stop()
    sweepControls.set({ x: '-110%', opacity: 0 })
    sweepControls.start({
      x: ['-110%', '110%'],
      opacity: [0, 0.7, 0],
      transition: { duration: 0.72, ease: [0.2, 0.7, 0.25, 1] },
    })
  }, [isAnimationActive, sweepControls, sweepId])

  const chooseTab = useCallback(
    (tab, shouldFocus = false) => {
      if (tab.id === activeTabId) {
        return
      }
      sweepControls.stop()
      setActiveTabId(tab.id)
      setSelectedTileIds(tab.tiles)
      setSweepId(tab.id)
      if (shouldFocus) {
        tabRefs.current[TABS.findIndex((item) => item.id === tab.id)]?.focus()
      }
    },
    [activeTabId, sweepControls],
  )

  const handleTabClick = useCallback(
    (event) => {
      const tab = TABS.find(
        (item) => item.id === event.currentTarget.dataset.tab,
      )
      if (tab) {
        chooseTab(tab)
      }
    },
    [chooseTab],
  )

  const handleTabKeyDown = useCallback(
    (event, tabIndex) => {
      let nextIndex
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        nextIndex = (tabIndex + 1) % TABS.length
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        nextIndex = (tabIndex - 1 + TABS.length) % TABS.length
      } else if (event.key === 'Home') {
        nextIndex = 0
      } else if (event.key === 'End') {
        nextIndex = TABS.length - 1
      } else {
        return
      }

      event.preventDefault()
      chooseTab(TABS[nextIndex], true)
    },
    [chooseTab],
  )

  const toggleTile = useCallback((tileId) => {
    setSelectedTileIds((current) =>
      current.includes(tileId)
        ? current.filter((id) => id !== tileId)
        : [...current, tileId],
    )
  }, [])

  const resetSelection = useCallback(() => {
    setSelectedTileIds(activeTab.tiles)
  }, [activeTab])

  const schedulePointerGlow = useCallback(() => {
    if (pointerFrame.current) {
      return
    }
    pointerFrame.current = window.requestAnimationFrame(() => {
      boardRef.current?.style.setProperty(
        '--lx',
        `${pointerPosition.current.x}%`,
      )
      boardRef.current?.style.setProperty(
        '--ly',
        `${pointerPosition.current.y}%`,
      )
      pointerFrame.current = 0
    })
  }, [])

  const handleBoardPointerMove = useCallback(
    (event) => {
      const bounds = boardBounds.current
      if (reduceMotion || !bounds || !boardRef.current) {
        return
      }
      pointerPosition.current = {
        x: ((event.clientX - bounds.left) / bounds.width) * 100,
        y: ((event.clientY - bounds.top) / bounds.height) * 100,
      }
      schedulePointerGlow()
    },
    [reduceMotion, schedulePointerGlow],
  )

  const handleBoardPointerLeave = useCallback(() => {
    pointerPosition.current = { x: 50, y: 50 }
    schedulePointerGlow()
  }, [schedulePointerGlow])

  return (
    <section
      className="tally-hero"
      aria-labelledby="tally-hero-title"
      ref={heroRef}
    >
      <div
        className={`tally-hero__beam${isAnimationActive ? ' is-active' : ''}`}
        aria-hidden="true"
      />
      <div className="tally-hero__copy">
        <p className="tally-hero__eyebrow">
          <span aria-hidden="true" className="tally-hero__eyebrow-dot" />
          MADE FOR PRIVATE TUTORS
        </p>
        <h1 className="tally-hero__headline" id="tally-hero-title">
          {reduceMotion ? (
            <AnimatedHeadline
              lines={activeTab.lines}
              reduceMotion={reduceMotion}
            />
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                animate={{ y: '0%', opacity: 1 }}
                className="tally-hero__headline-animation"
                exit={{ y: '-110%', opacity: 0 }}
                initial={{ y: '110%', opacity: 0 }}
                key={activeTab.id}
                transition={{ duration: 0.22, ease: [0.2, 0.7, 0.25, 1] }}
              >
                <AnimatedHeadline
                  lines={activeTab.lines}
                  reduceMotion={reduceMotion}
                />
              </motion.span>
            </AnimatePresence>
          )}
        </h1>
        <p className="tally-hero__lede">
          A calm little system for your students, lessons, and fees — all in one
          tally.
        </p>
        <div className="tally-hero__actions">
          {user ? (
            <Link className="tally-button tally-button--primary" to="/app">
              Open app
              <span aria-hidden="true">→</span>
            </Link>
          ) : (
            <>
              <Link
                className="tally-button tally-button--primary"
                to="/register"
              >
                Get started
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                className="tally-button tally-button--secondary"
                to="/login"
              >
                Login
              </Link>
              {demoEnabled && (
                <button
                  className="tally-button tally-button--secondary"
                  disabled={demoLoading}
                  onClick={onTryDemo}
                  type="button"
                >
                  {demoLoading ? 'Opening demo…' : 'Try the demo'}
                </button>
              )}
            </>
          )}
        </div>
        {demoError && (
          <p className="tally-hero__error" role="alert">
            {demoError}
          </p>
        )}
        <div className="tally-hero__trust" aria-label="About TuitionTally">
          <span className="tally-hero__trust-mark" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none">
              <path
                d="m4 10 4 4 8-8"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
          </span>
          <span>Simple records, made for your teaching day</span>
        </div>
      </div>

      <div className="tally-hero__workbench">
        <div
          aria-label="Choose what you want to track"
          className="tally-tabs"
          role="radiogroup"
        >
          {TABS.map((tab, index) => (
            <button
              aria-checked={activeTabId === tab.id}
              className={`tally-tabs__button${activeTabId === tab.id ? ' is-active' : ''}`}
              data-tab={tab.id}
              key={tab.id}
              onClick={handleTabClick}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              ref={(element) => {
                tabRefs.current[index] = element
              }}
              role="radio"
              tabIndex={activeTabId === tab.id ? 0 : -1}
              type="button"
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          className="tally-board"
          onPointerLeave={handleBoardPointerLeave}
          onPointerMove={handleBoardPointerMove}
          ref={boardRef}
        >
          <div className="tally-board__header">
            <span className="tally-board__title">Your tutor desk</span>
            <span className="tally-board__sample">Sample data</span>
          </div>
          <div className="tally-board__tiles">
            {TILES.map((tile, index) => (
              <TallyTile
                index={index}
                isSelected={selectedTileIds.includes(tile.id)}
                key={tile.id}
                onToggle={toggleTile}
                reduceMotion={reduceMotion}
                tile={tile}
              />
            ))}
          </div>
          {!reduceMotion && sweepId !== null && (
            <motion.div
              animate={sweepControls}
              aria-hidden="true"
              className="tally-board__sweep"
              key={sweepId}
            />
          )}
        </div>

        <TallyDock
          isDefaultSelection={isDefaultSelection}
          onReset={resetSelection}
          onToggle={toggleTile}
          reduceMotion={reduceMotion}
          selectedTileIds={selectedTileIds}
        />
      </div>
    </section>
  )
}

export default TallyHero
