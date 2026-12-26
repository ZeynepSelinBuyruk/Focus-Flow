import { useState } from 'react'
import { breakMinutes, discardReview, saveReview, startBreak } from '../../data/current'
import type { Current } from '../../data/db'
import { focusedMs } from '../../timer/timer'
import { ConfirmButton } from '../../ui/ConfirmButton'
import { duration, plural } from '../../ui/format'
import { ReviewFields, type Review } from '../../ui/ReviewFields'
import { SessionStrip } from '../../ui/SessionStrip'
import { prepareSound } from './alerts'

interface Props {
  review: Extract<Current, { stage: 'review' }>
  subject: string
}

export function ReviewForm({ review, subject }: Props) {
  const [value, setValue] = useState<Review>({ rating: null, note: '' })
  const focused = focusedMs(review.result)
  const minutes = breakMinutes(review.result)

  return (
    <form
      className="start"
      onSubmit={(event) => {
        event.preventDefault()
        void saveReview(value)
      }}
    >
      <div className="stack-small">
        <h1>{focused >= review.result.plannedMs ? 'Session finished' : 'Session ended early'}</h1>
        <p className="muted">
          {subject}, {duration(focused)}, {plural(review.distractions.length, 'distraction')}
        </p>
        <SessionStrip focusedMs={focused} distractions={review.distractions} />
      </div>

      <ReviewFields value={value} onChange={setValue} />

      <div className="row">
        <button
          type="button"
          className="button primary"
          onClick={() => {
            prepareSound()
            void saveReview(value).then(() => startBreak(minutes, Date.now()))
          }}
        >
          Save and take a {minutes} min break
        </button>
        <button className="button">Save</button>
        <ConfirmButton label="Discard" confirmLabel="Discard session" onConfirm={() => void discardReview()} />
      </div>
    </form>
  )
}
