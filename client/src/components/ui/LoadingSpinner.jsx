import './LoadingSpinner.css'

function LoadingSpinner({ label = 'Loading' }) {
  return (
    <div className="loading-state" role="status">
      <span aria-hidden="true" className="loading-spinner" />
      <span>{label}</span>
    </div>
  )
}

export default LoadingSpinner
