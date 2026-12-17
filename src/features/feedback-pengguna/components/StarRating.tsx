import { useState } from 'react'
import { Star } from 'lucide-react'

interface StarRatingProps {
  value: number
  onChange: (value: number) => void
  label: string
  size?: number
  gapClassName?: string
  strokeWidth?: number
}

export default function StarRating({
  value,
  onChange,
  label,
  size = 22,
  gapClassName = 'gap-3',
  strokeWidth = 1.3,
}: StarRatingProps) {
  const [hovered, setHovered] = useState(0)
  const displayValue = hovered || value

  return (
    <div
      className={`inline-flex items-center ${gapClassName}`}
      role="radiogroup"
      aria-label={label}
      onMouseLeave={() => setHovered(0)}
    >
      {Array.from({ length: 5 }, (_, index) => {
        const starValue = index + 1
        const isActive = starValue <= displayValue

        return (
          <button
            key={starValue}
            type="button"
            role="radio"
            aria-checked={value === starValue}
            aria-label={`${starValue} dari 5 bintang`}
            onClick={() => onChange(starValue)}
            onMouseEnter={() => setHovered(starValue)}
            className={`cursor-pointer border-0 bg-transparent p-0 transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue,#0047b3)] ${
              isActive ? 'text-[#f59e0b]' : 'text-[#b6bec9]'
            }`}
          >
            <Star
              size={size}
              strokeWidth={strokeWidth}
              fill={isActive ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        )
      })}
    </div>
  )
}
