import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import './FloatingInput.css'

function FloatingInput({
  label,
  value,
  onChange,
  type = 'text',
  onFocus,
  onBlur,
  className = '',
  ...inputProps
}) {
  const [isFocused, setIsFocused] = useState(false)
  const reduceMotion = useReducedMotion()
  const hasValue = value !== '' && value !== null && value !== undefined
  const isRaised = isFocused || hasValue || type === 'date' || type === 'month'

  function handleFocus(event) {
    setIsFocused(true)
    onFocus?.(event)
  }

  function handleBlur(event) {
    setIsFocused(false)
    onBlur?.(event)
  }

  return (
    <div
      className={`floating-input ${isFocused ? 'is-focused' : ''} ${
        isRaised ? 'is-raised' : ''
      }`}
    >
      <input
        {...inputProps}
        aria-label={label}
        className={`floating-input__field ${className}`.trim()}
        onBlur={handleBlur}
        onChange={onChange}
        onFocus={handleFocus}
        type={type}
        value={value ?? ''}
      />
      <span className="floating-input__label" aria-hidden="true">
        {Array.from(label).map((letter, index) => (
          <motion.span
            key={`${letter}-${index}`}
            animate={{ y: isRaised ? -22 : 0 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : {
                    type: 'spring',
                    stiffness: 260,
                    damping: 20,
                    delay: index * 0.05,
                  }
            }
          >
            {letter === ' ' ? '\u00a0' : letter}
          </motion.span>
        ))}
      </span>
    </div>
  )
}

export default FloatingInput
