import { useEffect, useId, useRef } from 'react'
import './ConfirmDialog.css'

function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  isBusy = false,
  onCancel,
  onConfirm,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const messageId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  function handleCancel(event) {
    event.preventDefault()
    onCancel()
  }

  return (
    <dialog
      aria-describedby={messageId}
      aria-labelledby={titleId}
      className="confirm-dialog"
      onCancel={handleCancel}
      ref={dialogRef}
    >
      <h2 id={titleId}>{title}</h2>
      <p id={messageId}>{message}</p>
      <div className="confirm-dialog-actions">
        <button
          className="secondary-button"
          disabled={isBusy}
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
        <button
          className="danger-button"
          disabled={isBusy}
          onClick={onConfirm}
          type="button"
        >
          {isBusy ? 'Deleting…' : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}

export default ConfirmDialog
