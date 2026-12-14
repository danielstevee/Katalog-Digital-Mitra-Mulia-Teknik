import { useEffect, useState } from 'react'

const INTRO_KEY = 'mmt-intro-seen'

export default function PageIntro() {
  const [phase, setPhase] = useState<'enter' | 'exit' | 'done'>('enter')

  useEffect(() => {
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.sessionStorage.getItem(INTRO_KEY)
    ) {
      setPhase('done')
      return
    }

    window.sessionStorage.setItem(INTRO_KEY, '1')

    const exitTimer = window.setTimeout(() => setPhase('exit'), 750)
    const doneTimer = window.setTimeout(() => setPhase('done'), 1350)

    return () => {
      window.clearTimeout(exitTimer)
      window.clearTimeout(doneTimer)
    }
  }, [])

  if (phase === 'done') return null

  return (
    <div
      className={`page-intro${phase === 'exit' ? ' is-exiting' : ''}`}
      aria-hidden="true"
    >
      <div className="page-intro-inner">
        <img src="/logo.svg" alt="" className="page-intro-logo" />
        <span className="page-intro-line" />
      </div>
    </div>
  )
}
