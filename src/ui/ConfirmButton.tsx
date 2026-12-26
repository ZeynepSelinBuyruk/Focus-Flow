import { useState } from 'react'

/** Asks once more in place before it does something that cannot be undone. */
export function ConfirmButton(props: { label: string; confirmLabel: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)

  if (!asking) {
    return (
      <button type="button" className="button quiet danger" onClick={() => setAsking(true)}>
        {props.label}
      </button>
    )
  }
  return (
    <span className="row">
      <button
        type="button"
        className="button danger"
        autoFocus
        onClick={() => {
          setAsking(false)
          props.onConfirm()
        }}
      >
        {props.confirmLabel}
      </button>
      <button type="button" className="button quiet" onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  )
}
