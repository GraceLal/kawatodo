import { useEffect, useState } from 'react'
import { AFFIRMATIONS, AFFIRMATION_INTERVAL_MS } from '../theme'

/** Rotating soft affirmation line under the title. */
export function Affirmation() {
  const [index, setIndex] = useState(() =>
    Math.floor(Math.random() * AFFIRMATIONS.length),
  )

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % AFFIRMATIONS.length)
    }, AFFIRMATION_INTERVAL_MS)
    return () => clearInterval(id)
  }, [])

  return (
    <p className="affirmation" key={index}>
      {AFFIRMATIONS[index]}
    </p>
  )
}
