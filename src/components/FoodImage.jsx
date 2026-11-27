import { useState } from 'react'

export default function FoodImage({ item, className = '' }) {
  const [failed, setFailed] = useState(false)

  if (failed || !item.image) {
    return (
      <div className={`food-image-fallback ${className}`} aria-label={item.name}>
        <span aria-hidden="true">{item.emoji || '🍽️'}</span>
      </div>
    )
  }

  return (
    <img
      className={`food-image ${className}`}
      src={item.image}
      alt={item.name}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}
