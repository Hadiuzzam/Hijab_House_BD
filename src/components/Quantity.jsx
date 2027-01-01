import { Minus, Plus } from './icons'

export default function Quantity({ value, max, onChange }) {
  return (
    <div className="quantity">
      <button
        type="button"
        aria-label="পরিমাণ কমান"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={16} />
      </button>
      <output aria-label="পরিমাণ">{value}</output>
      <button
        type="button"
        aria-label="পরিমাণ বাড়ান"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  )
}

