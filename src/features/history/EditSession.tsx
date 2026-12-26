import { useEffect, useRef, useState } from 'react'
import { db, type Session } from '../../data/db'
import { findOrCreateSubject } from '../../data/subjects'
import { ConfirmButton } from '../../ui/ConfirmButton'
import { longDate, timeOfDay } from '../../ui/format'
import { ReviewFields, type Review } from '../../ui/ReviewFields'

export function EditSession(props: { session: Session; subject: string; onClose: () => void }) {
  const { session, onClose } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const [subject, setSubject] = useState(props.subject)
  const [review, setReview] = useState<Review>({ rating: session.rating, note: session.note })

  useEffect(() => dialog.current?.showModal(), [])

  async function save() {
    await db.transaction('rw', db.sessions, db.subjects, async () => {
      const { id } = await findOrCreateSubject(subject)
      await db.sessions.update(session.id, { subjectId: id, rating: review.rating, note: review.note.trim() })
    })
    onClose()
  }

  return (
    <dialog ref={dialog} aria-labelledby="edit-title" onClose={onClose}>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <div>
          <h2 id="edit-title">Edit session</h2>
          <p className="hint">
            {longDate(session.startedAt)}, {timeOfDay(session.startedAt)} to {timeOfDay(session.endedAt)}
          </p>
        </div>
        <label className="field">
          Subject
          <input
            required
            pattern=".*\S.*"
            maxLength={60}
            autoComplete="off"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          />
        </label>
        <ReviewFields value={review} onChange={setReview} />
        <div className="row">
          <button className="button primary">Save</button>
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <ConfirmButton
            label="Delete"
            confirmLabel="Delete session"
            onConfirm={() => void db.sessions.delete(session.id).then(onClose)}
          />
        </div>
      </form>
    </dialog>
  )
}
