const labels = ['Scattered', 'Restless', 'Okay', 'Focused', 'Fully focused']

export interface Review {
  rating: number | null
  note: string
}

export function ReviewFields({ value, onChange }: { value: Review; onChange: (value: Review) => void }) {
  return (
    <>
      <fieldset>
        <legend>How focused were you?</legend>
        <div className="rating">
          {labels.map((label, index) => (
            <label key={label} title={label}>
              <input
                type="radio"
                name="rating"
                aria-label={`${index + 1}, ${label}`}
                checked={value.rating === index + 1}
                onChange={() => onChange({ ...value, rating: index + 1 })}
              />
              <span aria-hidden="true">{index + 1}</span>
            </label>
          ))}
        </div>
        <p className="hint" aria-hidden="true">
          {value.rating ? labels[value.rating - 1] : '1 is scattered, 5 is fully focused'}
        </p>
      </fieldset>
      <label className="field">
        Note
        <textarea
          rows={2}
          maxLength={500}
          placeholder="Optional"
          value={value.note}
          onChange={(event) => onChange({ ...value, note: event.target.value })}
        />
      </label>
    </>
  )
}
