import { useState } from 'react'
import type { Subject } from '../../data/db'
import { renameSubject } from '../../data/subjects'

export function SubjectName({ subject }: { subject: Subject }) {
  const [name, setName] = useState(subject.name)
  const [taken, setTaken] = useState(false)

  return (
    <form
      className="row"
      onSubmit={(event) => {
        event.preventDefault()
        void renameSubject(subject.id, name).then((renamed) => setTaken(!renamed))
      }}
    >
      <input
        className="grow"
        aria-label={`Name of ${subject.name}`}
        required
        pattern=".*\S.*"
        maxLength={60}
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          setTaken(false)
        }}
      />
      {name.trim() !== subject.name && <button className="button">Rename</button>}
      {taken && (
        <p className="error" role="alert">
          Another subject has this name.
        </p>
      )}
    </form>
  )
}
