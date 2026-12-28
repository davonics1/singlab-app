import { Component } from 'react'
import { captureError } from './monitoring'
import './ErrorBoundary.css'

/**
 * Minimal error boundary for SingLab.
 *
 * Used twice: around the whole app in main.jsx (shell/auth failures) and
 * around <PageContent /> in App.jsx (individual page failures, where it
 * is keyed by route so navigating elsewhere clears the error).
 * Rendering the normal UI is untouched; this only renders the fallback
 * after a render error, replacing a blank white screen.
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('SingLab encountered an unexpected error:', error, info)
    captureError(error, { componentStack: info?.componentStack })
  }

  handleRetry = () => {
    this.setState({ hasError: false })
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const className = this.props.fullscreen
      ? 'error-boundary error-boundary--fullscreen'
      : 'error-boundary'

    return (
      <div className={className} role="alert">
        <div className="error-boundary-card">
          <h1
            className="error-boundary-title"
            tabIndex={-1}
            ref={element => {
              element?.focus()
            }}
          >
            Something went wrong
          </h1>
          <p className="error-boundary-text">
            SingLab hit an unexpected problem showing this screen. Try
            again, or reload the app. Any changes that were not saved
            before the error may need to be repeated.
          </p>
          <div className="error-boundary-actions">
            <button
              type="button"
              className="error-boundary-button error-boundary-button--primary"
              onClick={this.handleRetry}
            >
              Try again
            </button>
            <button
              type="button"
              className="error-boundary-button"
              onClick={this.handleReload}
            >
              Reload SingLab
            </button>
          </div>
          <p className="error-boundary-note">
            If this keeps happening after a reload, please let us know what
            you were doing when it happened.
          </p>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
