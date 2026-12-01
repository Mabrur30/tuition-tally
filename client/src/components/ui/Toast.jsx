import { useEffect } from 'react'
import './Toast.css'

function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) {
      return undefined
    }

    const timeoutId = window.setTimeout(onClose, 3000)
    return () => window.clearTimeout(timeoutId)
  }, [onClose, toast])

  if (!toast) {
    return null
  }

  const isError = toast.type === 'error'

  return (
    <div
      className={`toast ${isError ? 'toast-error' : 'toast-success'}`}
      role={isError ? 'alert' : 'status'}
    >
      <span>{toast.message}</span>
      <button
        aria-label="Dismiss notification"
        className="toast-close"
        onClick={onClose}
        type="button"
      >
        ×
      </button>
    </div>
  )
}

export default Toast
